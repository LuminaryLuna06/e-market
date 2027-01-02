import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Response } from 'express';
import { UserRole } from '../../common/constants/enums';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CatalogImportService } from './catalog-import.service';
import { CatalogService } from './catalog.service';
import {
  AuditLogQueryDto,
  BulkDeleteDto,
  CatalogListQueryDto,
} from './dto/catalog-query.dto';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';

const CATALOG_READ_ROLES = [
  UserRole.STORE_MANAGER,
  UserRole.SYSTEM_ADMIN,
  UserRole.SUPER_ADMIN,
];

const CATALOG_WRITE_ROLES = [
  UserRole.SYSTEM_ADMIN,
  UserRole.SUPER_ADMIN,
];

@ApiTags('Catalog (EPIC-03)')
@ApiBearerAuth()
@Controller('catalog')
export class CatalogController {
  constructor(
    private readonly catalogService: CatalogService,
    private readonly importService: CatalogImportService,
  ) {}

  // ===========================================================================
  // EXCEL IMPORT & TEMPLATE & AUDIT LOGS
  // (Placed before parameterized routes like products/:id)
  // ===========================================================================

  @Roles(...CATALOG_WRITE_ROLES)
  @Get('import-errors/:reportId')
  @ApiOperation({ summary: 'Tải file Excel báo cáo dòng lỗi sau khi Import' })
  downloadErrorReport(
    @Param('reportId') reportId: string,
    @Res() res: Response,
  ) {
    const { filename, buffer } = this.importService.getErrorReport(reportId);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Get(':type/import-template')
  @ApiOperation({ summary: 'Tải file mẫu Excel (.xlsx) chuẩn để Import' })
  async downloadTemplate(
    @Param('type') type: string,
    @Res() res: Response,
  ) {
    const { filename, buffer } = await this.importService.generateTemplate(type);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Post(':type/bulk-delete')
  @ApiOperation({ summary: 'Xóa hàng loạt danh mục theo danh sách ID' })
  async bulkDelete(
    @Param('type') type: string,
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.catalogService.bulkDelete(type, dto.ids, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Post(':type/import')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Import dữ liệu danh mục từ tệp Excel (.xlsx)' })
  async importExcel(
    @Param('type') type: string,
    @UploadedFile()
    file: { buffer: Buffer; originalname?: string; mimetype?: string } | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!file) {
      throw new BadRequestException({
        code: 'MS02',
        message: 'Vui lòng đính kèm tệp Excel (.xlsx) trong trường "file".',
      });
    }
    const data = await this.importService.importExcel(type, file.buffer, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_READ_ROLES)
  @Get('audit-logs')
  @ApiOperation({ summary: 'Tra cứu nhật ký thao tác danh mục (chỉ đọc)' })
  async listAuditLogs(@Query() query: AuditLogQueryDto) {
    const data = await this.catalogService.listAuditLogs(query);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  // ===========================================================================
  // CATEGORIES
  // ===========================================================================

  @Roles(...CATALOG_READ_ROLES)
  @Get('categories')
  @ApiOperation({ summary: 'Danh sách ngành hàng (phân trang 20 dòng/trang)' })
  async listCategories(@Query() query: CatalogListQueryDto) {
    const data = await this.catalogService.listCategories(query);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Post('categories')
  @ApiOperation({ summary: 'Tạo ngành hàng mới' })
  async createCategory(
    @Body() dto: CreateCategoryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.catalogService.createCategory(dto, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Put('categories/:id')
  @ApiOperation({ summary: 'Cập nhật ngành hàng (Optimistic Lock version)' })
  async updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.catalogService.updateCategory(id, dto, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Delete('categories/:id')
  @ApiOperation({ summary: 'Xóa ngành hàng (chặn nếu còn sản phẩm tham chiếu)' })
  async deleteCategory(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.catalogService.deleteCategory(id, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data: null };
  }

  // ===========================================================================
  // PRODUCTS
  // ===========================================================================

  @Roles(...CATALOG_READ_ROLES)
  @Get('products')
  @ApiOperation({ summary: 'Danh sách sản phẩm (phân trang 20 dòng/trang)' })
  async listProducts(@Query() query: CatalogListQueryDto) {
    const data = await this.catalogService.listProducts(query);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_READ_ROLES)
  @Get('products/:id')
  @ApiOperation({ summary: 'Chi tiết sản phẩm' })
  async getProduct(@Param('id') id: string) {
    const data = await this.catalogService.getProductById(id);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Post('products')
  @ApiOperation({ summary: 'Tạo sản phẩm mới' })
  async createProduct(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.catalogService.createProduct(dto, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Put('products/:id')
  @ApiOperation({ summary: 'Cập nhật sản phẩm (Optimistic Lock version)' })
  async updateProduct(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.catalogService.updateProduct(id, dto, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Patch('products/:id/deactivate')
  @ApiOperation({ summary: 'Ngừng hoạt động sản phẩm (khi đã phát sinh giao dịch)' })
  async deactivateProduct(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.catalogService.deactivateProduct(id, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Delete('products/:id')
  @ApiOperation({ summary: 'Xóa sản phẩm (chặn MS10 nếu còn tồn/giao dịch)' })
  async deleteProduct(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.catalogService.deleteProduct(id, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data: null };
  }

  // ===========================================================================
  // SUPPLIERS
  // ===========================================================================

  @Roles(...CATALOG_READ_ROLES)
  @Get('suppliers')
  @ApiOperation({ summary: 'Danh sách nhà cung cấp' })
  async listSuppliers(@Query() query: CatalogListQueryDto) {
    const data = await this.catalogService.listSuppliers(query);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Post('suppliers')
  @ApiOperation({ summary: 'Tạo nhà cung cấp mới' })
  async createSupplier(
    @Body() dto: CreateSupplierDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.catalogService.createSupplier(dto, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Put('suppliers/:id')
  @ApiOperation({ summary: 'Cập nhật nhà cung cấp' })
  async updateSupplier(
    @Param('id') id: string,
    @Body() dto: UpdateSupplierDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.catalogService.updateSupplier(id, dto, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Roles(...CATALOG_WRITE_ROLES)
  @Delete('suppliers/:id')
  @ApiOperation({ summary: 'Xóa nhà cung cấp (chặn nếu đã tham chiếu ở kho/phiếu nhập)' })
  async deleteSupplier(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.catalogService.deleteSupplier(id, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data: null };
  }
}
