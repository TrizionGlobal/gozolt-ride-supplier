'use client';

import { apiClient } from '@/lib/api-client';
import type {
  FleetVehicle,
  FleetVehicleDetail,
  MaintenanceLog,
  FuelLog,
  CreateVehiclePayload,
  UpdateVehiclePayload,
} from '@/types';
import type { SupplierDocument } from '@/types';
import type { FleetDriverDetail } from '@/types';

let cachedVehicles: any = null;
let lastVehiclesParams = '';
let vehiclesCacheTimestamp = 0;
const CACHE_TTL = 300000; // 5 minutes

export const clearVehiclesCache = () => {
  cachedVehicles = null;
};

export const fleetService = {
  // Vehicles
  async getVehicles(params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<{
    data: FleetVehicle[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const paramsKey = JSON.stringify(params || {});
    if (
      cachedVehicles &&
      lastVehiclesParams === paramsKey &&
      Date.now() - vehiclesCacheTimestamp < CACHE_TTL
    ) {
      return cachedVehicles;
    }

    const res = await apiClient.get('/fleet/vehicles', { params });
    const mappedResponse = {
      data: res.data.data,
      total: res.data.meta?.total || 0,
      page: res.data.meta?.page || 1,
      limit: res.data.meta?.limit || 20,
      totalPages: res.data.meta?.totalPages || 1,
    };
    cachedVehicles = mappedResponse;
    lastVehiclesParams = paramsKey;
    vehiclesCacheTimestamp = Date.now();
    return mappedResponse;
  },

  async getVehicle(id: string): Promise<FleetVehicleDetail> {
    const res = await apiClient.get(`/fleet/vehicles/${id}`);
    return res.data;
  },

  async updateVehicle(id: string, payload: UpdateVehiclePayload): Promise<FleetVehicleDetail> {
    const res = await apiClient.patch(`/fleet/vehicles/${id}`, payload);
    clearVehiclesCache();
    return res.data;
  },

  async createVehicle(payload: CreateVehiclePayload): Promise<FleetVehicleDetail> {
    const res = await apiClient.post('/fleet/vehicles', payload);
    clearVehiclesCache();
    return res.data;
  },

  async createVehicleWithDocuments(payload: CreateVehiclePayload, docPayloads: any[]): Promise<FleetVehicleDetail> {
    const formData = new FormData();
    formData.append('vehicle', JSON.stringify(payload));

    const docMeta: Array<{
      fieldname: string;
      type: string;
      label?: string;
      expiresAt?: string;
    }> = [];

    if (docPayloads && docPayloads.length > 0) {
      docPayloads.forEach((p, index) => {
        if (!p.file) return;
        const fieldname = `file_${index}`;
        const safeLabel = (p.label || p.type).replace(/[^a-zA-Z0-9 -]/g, '').trim();
        const renamedFile = new File([p.file], `${safeLabel} - ${p.file.name}`, {
          type: p.file.type,
        });
        formData.append(fieldname, renamedFile);
        docMeta.push({
          fieldname,
          type: p.type,
          label: p.label,
          expiresAt: p.expiresAt,
        });
      });
    }

    formData.append('docMeta', JSON.stringify(docMeta));

    const vehicleRes = await apiClient.post('/suppliers/vehicles/with-documents', formData, {
      transformRequest: [
        (data, headers) => {
          delete headers['Content-Type'];
          return data;
        },
      ],
    });

    clearVehiclesCache();
    return vehicleRes.data;
  },

  // Driver for vehicle
  async getDriverDetail(driverId: string): Promise<FleetDriverDetail> {
    const res = await apiClient.get(`/suppliers/drivers/${driverId}`);
    return res.data;
  },

  // Documents for vehicle
  async getVehicleDocuments(vehicleId: string): Promise<SupplierDocument[]> {
    const res = await apiClient.get('/suppliers/documents', { 
      params: { 
        page: 1, 
        limit: 50,
        vehicleId: vehicleId
      } 
    });
    return res.data.data || res.data;
  },

  // Maintenance
  async getMaintenanceLogs(vehicleId: string, params?: { page?: number; limit?: number }): Promise<{
    data: MaintenanceLog[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const res = await apiClient.get(`/fleet/vehicles/${vehicleId}/maintenance`, { params });
    return res.data;
  },

  async createMaintenanceLog(
    vehicleId: string,
    payload: { type: string; description?: string; cost?: number; performedAt: string; nextDueAt?: string },
  ): Promise<MaintenanceLog> {
    const res = await apiClient.post(`/fleet/vehicles/${vehicleId}/maintenance`, payload);
    return res.data;
  },

  // Fuel
  async getFuelLogs(vehicleId: string, params?: { page?: number; limit?: number }): Promise<{
    data: FuelLog[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const res = await apiClient.get(`/fleet/vehicles/${vehicleId}/fuel`, { params });
    return res.data;
  },

  async createFuelLog(
    vehicleId: string,
    payload: { liters: number; cost: number; odometer?: number; filledAt: string },
  ): Promise<FuelLog> {
    const res = await apiClient.post(`/fleet/vehicles/${vehicleId}/fuel`, payload);
    return res.data;
  },

  // Active drivers (for assignment)
  async getActiveDrivers(): Promise<FleetDriverDetail[]> {
    const res = await apiClient.get('/suppliers/drivers', { params: { status: 'ACTIVE' } });
    return res.data.data || res.data;
  },
};
