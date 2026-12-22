import { Controller, Get, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Public, CurrentUser } from '../../common/decorators/auth.decorators';
import { ExamPinsService } from './exam-pins.service';
import { PurchaseExamPinDto } from './dto/exam-pin.dto';

@ApiTags('Exam PINs')
@Controller('exam-pins')
export class ExamPinsController {
  constructor(private readonly examPinsService: ExamPinsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List active exam PIN packages (WAEC, NECO, JAMB, etc.)' })
  @ApiResponse({ status: 200, description: 'Exam PIN packages retrieved successfully' })
  async getActiveExamPins() {
    return this.examPinsService.getActiveExamPins();
  }

  @Post('purchase')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Purchase exam result checker / registration PINs' })
  @ApiResponse({ status: 200, description: 'Exam PIN(s) generated successfully' })
  async purchaseExamPin(@CurrentUser() user: any, @Body() dto: PurchaseExamPinDto) {
    return this.examPinsService.purchaseExamPin(user.id, dto);
  }
}
