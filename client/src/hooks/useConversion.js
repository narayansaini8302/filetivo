import { useEffect, useRef, useState } from 'react';
import { fetchJobStatus, startConversion } from '../services/conversion.service.js';
import { extractApiError } from '../services/api.js';

export function useConversion() {
  const [job, setJob] = useState(null);
  const [converting, setConverting] = useState(false);
  const [conversionError, setConversionError] = useState(null);
  const pollRef = useRef(null);

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopPolling(), []);

  const convert = async (toolId, fileIds, options = {}) => {
    stopPolling();
    setConverting(true);
    setConversionError(null);
    try {
      const created = await startConversion(toolId, fileIds, options);
      setJob(created);

      pollRef.current = setInterval(async () => {
        try {
          const latest = await fetchJobStatus(created.jobId);
          setJob(latest);
          if (latest.status === 'completed') {
            stopPolling();
            setConverting(false);
          } else if (latest.status === 'failed') {
            stopPolling();
            setConverting(false);
            setConversionError(latest.errorMessage || 'Conversion failed.');
          }
        } catch (err) {
          stopPolling();
          setConverting(false);
          setConversionError(extractApiError(err, 'Failed to check conversion status.'));
        }
      }, 800);
    } catch (err) {
      setConverting(false);
      setConversionError(extractApiError(err, 'Could not start conversion.'));
    }
  };

  const resetConversion = () => {
    stopPolling();
    setJob(null);
    setConverting(false);
    setConversionError(null);
  };

  return {
    job,
    converting,
    conversionError,
    convert,
    resetConversion,
  };
}
