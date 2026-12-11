
import { ApiProperty } from '@nestjs/swagger';
import { PollResponseDto } from './poll-response.dto';

export class PollPaginationMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 25 })
  total: number;

  @ApiProperty({ example: 3 })
  totalPages: number;

  @ApiProperty({ example: true })
  hasNextPage: boolean;

  @ApiProperty({ example: false })
  hasPreviousPage: boolean;
}

export class PaginatedPollResponseDto {
  @ApiProperty({
    type: [PollResponseDto],
  })
  data: PollResponseDto[];

  @ApiProperty({
    type: PollPaginationMetaDto,
  })
  meta: PollPaginationMetaDto;
}
