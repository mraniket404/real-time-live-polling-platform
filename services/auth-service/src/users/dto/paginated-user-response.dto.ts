import { ApiProperty } from '@nestjs/swagger';
import { AdminUserResponseDto } from './admin-user-response.dto';

export class UserPaginationMetaDto {
  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  total!: number;

  @ApiProperty()
  totalPages!: number;

  @ApiProperty()
  hasNextPage!: boolean;

  @ApiProperty()
  hasPreviousPage!: boolean;
}

export class PaginatedUserResponseDto {
  @ApiProperty({
    type: [AdminUserResponseDto],
  })
  data!: AdminUserResponseDto[];

  @ApiProperty({
    type: UserPaginationMetaDto,
  })
  meta!: UserPaginationMetaDto;
}
