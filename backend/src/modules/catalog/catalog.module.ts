import { Module } from '@nestjs/common';
import { CatalogImportService } from './catalog-import.service';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';

@Module({
  controllers: [CatalogController],
  providers: [CatalogService, CatalogImportService],
  exports: [CatalogService],
})
export class CatalogModule {}
