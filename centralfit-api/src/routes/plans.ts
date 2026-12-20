import { Router } from 'express';
import { prisma } from '../prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { getCurrentRate } from '../lib/exchangeRate';
import { isPlanDurationUnit } from '../lib/planDuration';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res) => {
  if (!req.gymId) return res.status(401).json({ error: 'No autorizado' });

  const plans = await prisma.plan.findMany({
    where: { gymId: req.gymId },
    orderBy: [{ durationUnit: 'asc' }, { durationValue: 'asc' }],
  });

  const activeSubscriptions = await prisma.subscription.findMany({
    where: { endDate: { gte: new Date() }, plan: { gymId: req.gymId } },
    select: { planId: true, memberId: true },
    distinct: ['planId', 'memberId'],
  });
  const countMap = new Map<string, number>();
  for (const { planId } of activeSubscriptions) {
    countMap.set(planId, (countMap.get(planId) ?? 0) + 1);
  }

  let rate: { usdToBs: number; eurToBs: number | null } | null = null;
  try {
    rate = await getCurrentRate();
  } catch {
    rate = null;
  }

  res.json(
    plans.map((plan) => ({
      ...plan,
      activeMemberCount: countMap.get(plan.id) ?? 0,
      priceBsEstimate: rate ? Number(plan.priceUsd) * rate.usdToBs : null,
    }))
  );
});

router.post('/', async (req: AuthRequest, res) => {
  if (!req.gymId) return res.status(401).json({ error: 'No autorizado' });
  const { name, durationValue, durationUnit, priceUsd, priceUsdBs, description } = req.body;

  const parsedDurationValue = Number(durationValue);
  if (!name || !priceUsd) {
    return res.status(400).json({ error: 'Nombre y precio son requeridos' });
  }
  if (!Number.isInteger(parsedDurationValue) || parsedDurationValue < 1) {
    return res.status(400).json({ error: 'La duración debe ser un entero mayor a cero' });
  }
  if (!isPlanDurationUnit(durationUnit)) {
    return res.status(400).json({ error: 'La unidad de duración no es válida' });
  }

  const plan = await prisma.plan.create({
    data: { 
      gymId: req.gymId, 
      name, 
      durationValue: parsedDurationValue,
      durationUnit,
      priceUsd, 
      priceUsdBs: priceUsdBs || null, // Guardamos el segundo precio si viene
      description 
    },
  });

  res.status(201).json(plan);
});

router.patch('/:id', async (req: AuthRequest, res) => {
  if (!req.gymId) return res.status(401).json({ error: 'No autorizado' });
  const id = req.params.id;
  if (typeof id !== 'string') return res.status(400).json({ error: 'ID inválido' });

  const existing = await prisma.plan.findFirst({ where: { id, gymId: req.gymId } });
  if (!existing) return res.status(404).json({ error: 'Plan no encontrado' });

  const { name, durationValue, durationUnit, priceUsd, priceUsdBs, description } = req.body;
  const parsedDurationValue = durationValue === undefined ? existing.durationValue : Number(durationValue);
  const parsedDurationUnit = durationUnit === undefined ? existing.durationUnit : durationUnit;

  if (
    (durationValue !== undefined || durationUnit !== undefined) &&
    (!Number.isInteger(parsedDurationValue) || parsedDurationValue < 1 || !isPlanDurationUnit(parsedDurationUnit))
  ) {
    return res.status(400).json({ error: 'La duración del plan no es válida' });
  }

  const plan = await prisma.plan.update({
    where: { id },
    data: { 
      name, 
      durationValue: durationValue === undefined ? undefined : parsedDurationValue,
      durationUnit: durationUnit === undefined ? undefined : parsedDurationUnit,
      priceUsd, 
      priceUsdBs: priceUsdBs || null, 
      description 
    },
  });

  res.json(plan);
});

router.delete('/:id', async (req: AuthRequest, res) => {
  if (!req.gymId) return res.status(401).json({ error: 'No autorizado' });
  const id = req.params.id;
  if (typeof id !== 'string') return res.status(400).json({ error: 'ID inválido' });

  const existing = await prisma.plan.findFirst({ where: { id, gymId: req.gymId } });
  if (!existing) return res.status(404).json({ error: 'Plan no encontrado' });

  try {
    await prisma.plan.delete({ where: { id } });
    res.status(204).send();
  } catch (err: any) {
    if (err.code === 'P2003') {
      return res.status(409).json({ error: 'No se puede eliminar este plan porque tiene miembros o historial de pagos asociado.' });
    }
    throw err;
  }
});

export default router;