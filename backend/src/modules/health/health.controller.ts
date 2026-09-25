import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '../../database/prisma.service';
import { Public } from '../../common/decorators/auth.decorators';

@Public()
@ApiTags('Health & Monitoring')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'System Health & Readiness Check' })
  @ApiResponse({ status: 200, description: 'System is healthy and operational' })
  async checkHealth() {
    let dbStatus = 'healthy';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'degraded_or_offline';
    }

    const mem = process.memoryUsage();
    const toMB = (bytes: number) => Math.round((bytes / 1024 / 1024) * 100) / 100;

    return {
      status: dbStatus === 'healthy' ? 'ok' : 'degraded',
      service: 'SaniPay Backend API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: dbStatus,
      environment: process.env.NODE_ENV || 'development',
      runtime: {
        node: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      memory: {
        heapUsedMb: toMB(mem.heapUsed),
        heapTotalMb: toMB(mem.heapTotal),
        rssMb: toMB(mem.rss),
      },
    };
  }
}
