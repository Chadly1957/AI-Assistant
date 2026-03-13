const express = require('express');
const router = express.Router();
const jobsController = require('../controllers/jobsController');

router.get('/', jobsController.listJobs);
router.get('/:jobId', jobsController.getJob);
router.delete('/:jobId', jobsController.deleteJob);

module.exports = router;
