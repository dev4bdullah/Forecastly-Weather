const { Router } = require('express');
const {
  listRecentSearches,
  addRecentSearch,
  clearRecentSearches,
} = require('../controllers/recentSearches.controller');

const router = Router();

router.get('/', listRecentSearches);
router.post('/', addRecentSearch);
router.delete('/', clearRecentSearches);

module.exports = router;
