import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { DashboardService } from './dashboard.service';
import type { DashboardOverview } from './overview';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthUser): Promise<DashboardOverview> {
    return this.dashboardService.getOverview(user.id);
  }

  @Get('statistics')
  statistics(@CurrentUser() user: AuthUser): Promise<DashboardOverview> {
    return this.dashboardService.getOverview(user.id);
  }
}
