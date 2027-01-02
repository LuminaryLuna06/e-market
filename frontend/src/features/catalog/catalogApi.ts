import { apiClient } from '@/shared/lib/apiClient';

export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CategoryItem {
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  description: string | null;
  status: string;
  version: number;
  _count?: { products: number };
}

export interface ProductItem {
  productId: string;
  productCode: string;
  categoryId: string;
  productName: string;
  unit: string;
  listPrice: string | number;
  memberPrice: string | number | null;
  bulkPrice: string | number | null;
  minBulkQuantity: string | number;
  vatRate: string | number;
  isWeighted: boolean;
  barcode: string | null;
  origin: string | null;
  shelfLocation: string | null;
  description: string | null;
  imageUrl: string | null;
  status: string;
  version: number;
  category?: {
    categoryId: string;
    categoryCode: string;
    categoryName: string;
  };
}

export interface SupplierItem {
  supplierId: string;
  supplierCode: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  status: string;
}

export interface AuditLogItem {
  logId: string;
  action: string;
  targetEntity: string;
  targetId: string;
  oldValues: string | null;
  newValues: string | null;
  reason: string | null;
  createdAt: string;
  actor: {
    userId: string;
    username: string;
    fullName: string;
    role: string;
  } | null;
}

export interface ImportExcelResult {
  successCount: number;
  failCount: number;
  errorReportUrl: string | null;
  errors: { rowNumber: number; code: string; message: string }[];
}

export const catalogApi = {
  async listProducts(params: {
    search?: string;
    status?: string;
    categoryId?: string;
    minPrice?: number;
    maxPrice?: number;
    page: number;
    pageSize?: number;
  }) {
    const res = await apiClient.get<ApiResponse<PaginatedResponse<ProductItem>>>(
      '/catalog/products',
      { params },
    );
    return res.data.data;
  },

  async createProduct(payload: Record<string, unknown>) {
    const res = await apiClient.post<ApiResponse<ProductItem>>(
      '/catalog/products',
      payload,
    );
    return res.data;
  },

  async updateProduct(id: string, payload: Record<string, unknown>) {
    const res = await apiClient.put<ApiResponse<ProductItem>>(
      `/catalog/products/${id}`,
      payload,
    );
    return res.data;
  },

  async deactivateProduct(id: string) {
    const res = await apiClient.patch<ApiResponse<ProductItem>>(
      `/catalog/products/${id}/deactivate`,
    );
    return res.data;
  },

  async deleteProduct(id: string) {
    const res = await apiClient.delete<ApiResponse<null>>(
      `/catalog/products/${id}`,
    );
    return res.data;
  },

  async listCategories(params: {
    search?: string;
    status?: string;
    page: number;
    pageSize?: number;
  }) {
    const res = await apiClient.get<ApiResponse<PaginatedResponse<CategoryItem>>>(
      '/catalog/categories',
      { params },
    );
    return res.data.data;
  },

  async createCategory(payload: Record<string, unknown>) {
    const res = await apiClient.post<ApiResponse<CategoryItem>>(
      '/catalog/categories',
      payload,
    );
    return res.data;
  },

  async updateCategory(id: string, payload: Record<string, unknown>) {
    const res = await apiClient.put<ApiResponse<CategoryItem>>(
      `/catalog/categories/${id}`,
      payload,
    );
    return res.data;
  },

  async deleteCategory(id: string) {
    const res = await apiClient.delete<ApiResponse<null>>(
      `/catalog/categories/${id}`,
    );
    return res.data;
  },

  async listSuppliers(params: {
    search?: string;
    status?: string;
    page: number;
    pageSize?: number;
  }) {
    const res = await apiClient.get<ApiResponse<PaginatedResponse<SupplierItem>>>(
      '/catalog/suppliers',
      { params },
    );
    return res.data.data;
  },

  async createSupplier(payload: Record<string, unknown>) {
    const res = await apiClient.post<ApiResponse<SupplierItem>>(
      '/catalog/suppliers',
      payload,
    );
    return res.data;
  },

  async updateSupplier(id: string, payload: Record<string, unknown>) {
    const res = await apiClient.put<ApiResponse<SupplierItem>>(
      `/catalog/suppliers/${id}`,
      payload,
    );
    return res.data;
  },

  async deleteSupplier(id: string) {
    const res = await apiClient.delete<ApiResponse<null>>(
      `/catalog/suppliers/${id}`,
    );
    return res.data;
  },

  async bulkDelete(
    type: 'products' | 'categories' | 'suppliers',
    ids: string[],
  ) {
    const res = await apiClient.post<
      ApiResponse<{
        deletedCount: number;
        failCount: number;
        failedItems: { id: string; message: string }[];
      }>
    >(`/catalog/${type}/bulk-delete`, { ids });
    return res.data.data;
  },

  async listAuditLogs(params: {
    search?: string;
    targetEntity?: string;
    action?: string;
    page: number;
    pageSize?: number;
  }) {
    const res = await apiClient.get<ApiResponse<PaginatedResponse<AuditLogItem>>>(
      '/catalog/audit-logs',
      { params },
    );
    return res.data.data;
  },

  async downloadTemplate(type: 'products' | 'categories' | 'suppliers') {
    const res = await apiClient.get(`/catalog/${type}/import-template`, {
      responseType: 'blob',
    });
    return res.data as Blob;
  },

  async importExcel(
    type: 'products' | 'categories' | 'suppliers',
    file: File,
  ) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<ApiResponse<ImportExcelResult>>(
      `/catalog/${type}/import`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return res.data.data;
  },

  async downloadErrorReport(urlPath: string) {
    const normalized = urlPath.replace(/^\/api\/v1/, '');
    const res = await apiClient.get(normalized, { responseType: 'blob' });
    return res.data as Blob;
  },
};
