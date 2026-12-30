import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { VocabularyService } from './vocabulary.service';
import {
  CreateVocabularyDto,
  ListVocabularyQueryDto,
  UpdateVocabularyDto,
} from './dto/vocabulary.dto';
import { Vocabulary } from './vocabulary.entity';
import type { VocabularyPage } from './vocabulary.service';

@ApiTags('Vocabulary')
@ApiBearerAuth()
@Controller('vocabulary')
@UseGuards(JwtAuthGuard)
export class VocabularyController {
  constructor(private readonly vocabularyService: VocabularyService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListVocabularyQueryDto,
  ): Promise<VocabularyPage> {
    return this.vocabularyService.list(user.id, query);
  }

  @Get(':id')
  getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST })) id: string,
  ): Promise<Vocabulary> {
    return this.vocabularyService.getOne(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateVocabularyDto): Promise<Vocabulary> {
    return this.vocabularyService.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST })) id: string,
    @Body() dto: UpdateVocabularyDto,
  ): Promise<Vocabulary> {
    return this.vocabularyService.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST })) id: string,
  ): Promise<void> {
    await this.vocabularyService.remove(user.id, id);
  }
}
