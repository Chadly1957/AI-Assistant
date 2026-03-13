import { useState, useEffect, useRef } from 'react';
import { getJobStatus, Job } from '../api';

export function useJobPoller(jobId: string | null, intervalMs = 4000) {
  const [job, setJob] = useState<Job | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!jobId) return;

    const poll = async () => {
      try {
        const j = await getJobStatus(jobId);
        setJob(j);
        if (j.status === 'succeeded' || j.status === 'failed' || j.status === 'canceled') {
          if (timerRef.current) clearInterval(timerRef.current);
        }
      } catch (err) {
        console.error('Poll error', err);
      }
    };

    poll();
    timerRef.current = setInterval(poll, intervalMs);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [jobId, intervalMs]);

  return job;
}
