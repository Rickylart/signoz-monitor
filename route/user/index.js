import { Router } from 'express';
import { withSpan } from '../../functions/tracing.js';
import logger from '../../functions/logger.js';

const router = Router();

// In-memory store
let users = [];
let nextId = 1;

// GET /users — list all users
router.get('/', async (req, res) => {
  logger.info('Listing all users', { count: users.length });
  await withSpan('user.list', { 'users.count': users.length }, () => {
    res.json(users);
  });
});

// GET /users/:id — get a single user
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  logger.info('Fetching user by id', { userId: id });
  await withSpan('user.getById', { 'user.id': id }, () => {
    const user = users.find((u) => u.id === id);
    if (!user) {
      logger.warn('User not found', { userId: id });
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  });
});

// POST /users — create a user
router.post('/', async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'name and email are required' });
  }

  await withSpan('user.create', { 'user.email': email }, (span) => {
    const user = { id: nextId++, name, email };
    users.push(user);
    span.setAttribute('user.id', user.id);
    logger.info('User created', { userId: user.id, email });
    res.status(201).json(user);
  });
});

// PUT /users/:id — update a user
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  await withSpan('user.update', { 'user.id': id }, () => {
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) {
      logger.warn('Update failed — user not found', { userId: id });
      return res.status(404).json({ error: 'User not found' });
    }

    const { name, email } = req.body;
    if (name) users[index].name = name;
    if (email) users[index].email = email;

    logger.info('User updated', { userId: id });
    res.json(users[index]);
  });
});

// DELETE /users/:id — delete a user
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  await withSpan('user.delete', { 'user.id': id }, () => {
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) {
      logger.warn('Delete failed — user not found', { userId: id });
      return res.status(404).json({ error: 'User not found' });
    }

    users.splice(index, 1);
    logger.info('User deleted', { userId: id });
    res.status(204).send();
  });
});

export default router;
