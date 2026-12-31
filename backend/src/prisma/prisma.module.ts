import { Global, Module } from '@nestjs/common';
import { BackupPrismaService } from './backup-prisma.service';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService, BackupPrismaService],
  exports: [PrismaService, BackupPrismaService],
})
export class PrismaModule {}
