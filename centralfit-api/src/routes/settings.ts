import { Router } from 'express';
import { prisma } from '../prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res) => {
  if (!req.gymId) return res.status(401).json({ error: 'No autorizado' });

  const settings = await prisma.gymSettings.upsert({
    where: { gymId: req.gymId },
    create: { gymId: req.gymId },
    update: {},
  });
  const gym = await prisma.gym.findUnique({
    where: { id: req.gymId },
    select: { rif: true },
  });

  res.json({ ...settings, rif: gym?.rif ?? '' });
});

router.patch('/', async (req: AuthRequest, res) => {
  if (!req.gymId) return res.status(401).json({ error: 'No autorizado' });

  const { graceDays, rateType, rif } = req.body;
  
  if (typeof graceDays !== 'number' || graceDays < 0 || graceDays > 30) {
    return res.status(400).json({ error: 'graceDays debe ser un número entre 0 y 30' });
  }
  
  if (rateType && !['BCV', 'Euro'].includes(rateType)) {
    return res.status(400).json({ error: 'rateType debe ser BCV o Euro' });
  }
  if (rif !== undefined && rif !== null && typeof rif !== 'string') {
    return res.status(400).json({ error: 'rif debe ser texto' });
  }
  if (typeof rif === 'string' && rif.trim().length > 30) {
    return res.status(400).json({ error: 'El RIF no puede superar 30 caracteres' });
  }

  const result = await prisma.$transaction(async (tx) => {
    const settings = await tx.gymSettings.upsert({
      where: { gymId: req.gymId },
      create: { gymId: req.gymId, graceDays, rateType: rateType || 'BCV' },
      update: { graceDays, ...(rateType && { rateType }) },
    });
    const gym = rif !== undefined
      ? await tx.gym.update({
          where: { id: req.gymId },
          data: { rif: typeof rif === 'string' ? rif.trim() || null : null },
          select: { rif: true },
        })
      : await tx.gym.findUnique({
          where: { id: req.gymId },
          select: { rif: true },
        });
    return { settings, rif: gym?.rif ?? '' };
  });

  res.json({ ...result.settings, rif: result.rif });
});

export default router;