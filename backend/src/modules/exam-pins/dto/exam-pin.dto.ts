import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  Max,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PurchaseExamPinDto {
  @ApiProperty({ example: 'WAEC', description: 'Exam PIN package ID or code (e.g. WAEC, NECO, JAMB)' })
  @IsString()
  @IsNotEmpty()
  examCodeOrId: string;

  @ApiPropertyOptional({ example: 1, description: 'Number of PINs to purchase (1 to 10)', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  quantity?: number = 1;

  @ApiProperty({ example: '1234', description: '4-digit transaction PIN' })
  @IsString()
  @Matches(/^\d{4}$/, { message: 'PIN must be exactly 4 numeric digits' })
  pin: string;

  @ApiPropertyOptional({ example: 'idem_exam_123456', description: 'Unique client idempotency key' })
  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}
