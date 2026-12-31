import { Global, Module } from '@nestjs/common';
import { MaintenanceStateService } from './guards/maintenance.guard';

@Global()
@Module({
  providers: [MaintenanceStateService],
  exports: [MaintenanceStateService],
})
export class CommonModule {}
