import { PartialType } from '@nestjs/swagger';
import { CreateHiddenPointDto } from './create-hidden-point.dto';

export class UpdateHiddenPointDto extends PartialType(CreateHiddenPointDto) {}
