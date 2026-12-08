import { useCallback, useEffect, useRef, useState } from 'react';
import { hardwareService } from '../services/hardwareService';
import type { HwAgentResponse, HwDeviceResponse, HwPrintJobResponse } from '../types/hardware';
import { useToast } from '../../../context/ToastContext';

type Tab = 'agents' | 'devices' | 'jobs' | 'rolls';
export function usePrinterResources(activeTab: Tab, canAgents: boolean, canDevices: boolean, canJobs: boolean) {
  const { error: toastError } = useToast();
  const [rollsVisited, setRollsVisited] = useState(activeTab === 'rolls');
  const [agents, setAgents] = useState<HwAgentResponse[]>([]);
  const [devices, setDevices] = useState<HwDeviceResponse[]>([]);
  const [jobs, setJobs] = useState<HwPrintJobResponse[]>([]);
  const [loading, setLoading] = useState({ agents: false, devices: false, jobs: false });
  const [verifyingAgents, setVerifyingAgents] = useState<ReadonlySet<string>>(new Set());
  const loaded = useRef({ agents: false, devices: false, jobs: false });
  const pending = useRef<Partial<Record<'agents' | 'devices' | 'jobs', Promise<void>>>>({});
  const active = useRef(activeTab); active.current = activeTab;
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const fetchResource = useCallback((key: 'agents' | 'devices' | 'jobs', force = false): Promise<void> => {
    if (pending.current[key]) return pending.current[key];
    if (loaded.current[key] && !force) return Promise.resolve();
    setLoading(previous => ({ ...previous, [key]: true }));
    const task = (async () => {
      try {
        if (key === 'agents') { const data = await hardwareService.getAgents(); if (mounted.current) setAgents(data.content || []); }
        if (key === 'devices') { const data = await hardwareService.getDevices(); if (mounted.current) setDevices(data.content || []); }
        if (key === 'jobs') { const data = await hardwareService.getPrintJobs(); if (mounted.current) setJobs(data.content || []); }
        loaded.current[key] = true;
      } catch { if (mounted.current) toastError('No se pudieron cargar los datos de hardware.'); }
      finally { delete pending.current[key]; if (mounted.current) setLoading(previous => ({ ...previous, [key]: false })); }
    })();
    pending.current[key] = task;
    return task;
  }, [toastError]);
  useEffect(() => {
    if (activeTab === 'rolls') setRollsVisited(true);
    if ((activeTab === 'agents' || activeTab === 'devices') && canAgents) void fetchResource('agents');
    if (activeTab === 'devices' && canDevices) void fetchResource('devices');
    if (activeTab === 'jobs' && canJobs) void fetchResource('jobs');
  }, [activeTab, canAgents, canDevices, canJobs, fetchResource]);
  const refresh = useCallback((key: 'agents' | 'devices' | 'jobs') => {
    loaded.current[key] = false;
    const visible = active.current === key || (key === 'agents' && active.current === 'devices');
    if (visible) return fetchResource(key, true);
    return Promise.resolve();
  }, [fetchResource]);
  const verifyAgent = useCallback(async (agent: HwAgentResponse) => {
    if (verifyingAgents.has(agent.id)) return;
    setVerifyingAgents(previous => new Set(previous).add(agent.id));
    try {
      const result = await hardwareService.verifyAgentConnection(agent.id);
      if (!mounted.current) return;
      setAgents(previous => previous.map(row => row.id === agent.id ? { ...row, status: result.status,
        lastVerificationAt: result.verifiedAt, lastVerificationConnected: result.connected } : row));
      // Recuperar también nombre del host y PIN consumido tras una vinculación.
      const updated = await hardwareService.getAgentById(agent.id);
      if (mounted.current) setAgents(previous => previous.map(row => row.id === agent.id ? updated : row));
    } catch (error: unknown) {
      if (mounted.current) {
        const response = (error as { response?: { status?: number; data?: { code?: string } } }).response;
        if (response?.status === 404 && response.data?.code === 'agent_not_found') { setAgents(previous => previous.filter(row => row.id !== agent.id)); toastError('La terminal ya no está disponible.'); }
        else toastError('No se pudo verificar la terminal. Intenta nuevamente.');
      }
    }
    finally { if (mounted.current) setVerifyingAgents(previous => { const next = new Set(previous); next.delete(agent.id); return next; }); }
  }, [verifyingAgents, toastError]);
  return { agents, devices, jobs, rollsVisited, isLoadingAgents: loading.agents, isLoadingDevices: loading.devices, isLoadingJobs: loading.jobs,
    loadAgents: () => refresh('agents'), loadDevices: () => refresh('devices'), loadJobs: () => refresh('jobs'), verifyAgent, verifyingAgents };
}
