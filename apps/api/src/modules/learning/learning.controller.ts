import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LearningService } from './learning.service';
import { StartSessionDto, SubmitAnswerDto } from './dto/study.dto';
import { LearningSession } from './learning-session.entity';
import { LearningAnswer } from './learning-answer.entity';
import type { SessionQuestion, StartedSession } from './learning.service';

@ApiTags('Study')
@ApiBearerAuth()
@Controller('study')
@UseGuards(JwtAuthGuard)
export class LearningController {
  constructor(private readonly learningService: LearningService) {}

  @Post('sessions')
  startSession(
    @CurrentUser() user: AuthUser,
    @Body() dto: StartSessionDto,
  ): Promise<StartedSession> {
    return this.learningService.startSession(user.id, dto);
  }

  @Get('sessions/:id')
  getSummary(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ errorHttpStatusCode: 400 })) id: string,
  ): Promise<LearningSession> {
    return this.learningService.getSummary(user.id, id);
  }

  @Get('sessions/:id/answers')
  getAnswers(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ errorHttpStatusCode: 400 })) id: string,
  ): Promise<LearningAnswer[]> {
    return this.learningService.getAnswers(user.id, id);
  }

  @Post('sessions/:id/answers')
  submitAnswer(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ errorHttpStatusCode: 400 })) id: string,
    @Body() dto: SubmitAnswerDto,
  ): Promise<{ answer: LearningAnswer; session: LearningSession; correctAnswer?: string }> {
    return this.learningService.submitAnswer(user.id, id, dto);
  }
}

export type { SessionQuestion };
