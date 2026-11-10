const { Router } = require('express');
const { compareCities } = require('../controllers/compare.controller');

const router = Router();

router.get('/', compareCities);

module.exports = router;
