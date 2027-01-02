import { apiClient } from '@/shared/lib/apiClient';
import type { ApiResponse, PaginatedResponse } from '../catalog/catalogApi';

export interface BackupConfigItem {
  configId: number;
  scheduledTime: string;
  backupDirectory: string;
  fileFormat: '.bak' | '.zip';
  retentionDays: number;
  isEnabled: boolean;
  updatedAt: string;
  updatedBy: string | null;
}

export interface BackupFileItem {
  backupId: string;
  fileName: string;
  filePath: string;
  fileFormat: '.bak' | '.zip';
  fileSize: string;
  checksum: string;
  backupType: 'DAILY' | 'MANUAL' | 'SAFETY';
  status: 'Valid' | 'Corrupted' | 'Deleted';
  createdAt: string;
  createdBy: string;
}

export interface BackupLogItem {
  logId: string;
  backupId: string | null;
  operationType: 'BACKUP' | 'RESTORE';
  status: 'SUCCESS' | 'FAILED';
  durationMs: number;
  errorCode: string | null;
  errorMessage: string | null;
  executedBy: string;
  executedAt: string;
  backupFile?: {
    backupId: string;
    fileName: string;
    fileFormat: string;
    fileSize: string;
    checksum: string;
    backupType: string;
    status: string;
  } | null;
}

export const backupApi = {
  async getConfig() {
    const res = await apiClient.get<ApiResponse<BackupConfigItem>>(
      '/backup/config',
    );
    return res.data.data;
  },

  async updateConfig(payload: {
    scheduledTime: string;
    fileFormat: '.bak' | '.zip';
    retentionDays: number;
    isEnabled: boolean;
  }) {
    const res = await apiClient.put<ApiResponse<BackupConfigItem>>(
      '/backup/config',
      payload,
    );
    return res.data;
  },

  async runManualBackup() {
    const res = await apiClient.post<ApiResponse<BackupFileItem>>(
      '/backup/run',
    );
    return res.data;
  },

  async listFiles(params: { status?: string; page: number; pageSize?: number }) {
    const res = await apiClient.get<
      ApiResponse<PaginatedResponse<BackupFileItem>>
    >('/backup/files', { params });
    return res.data.data;
  },

  async listLogs(params: {
    operationType?: string;
    status?: string;
    page: number;
    pageSize?: number;
  }) {
    const res = await apiClient.get<
      ApiResponse<PaginatedResponse<BackupLogItem>>
    >('/backup/logs', { params });
    return res.data.data;
  },

  async restore(payload: { backupId: string; password: string }) {
    const res = await apiClient.post<
      ApiResponse<{
        restoredFile: string;
        safetyBackupPath: string;
        durationMs: number;
      }>
    >('/backup/restore', payload);
    return res.data;
  },
};
