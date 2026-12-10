import {
  Entity,
  PrimaryColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';

import { Response } from '../../responses/entities/response.entity';

@Entity({
  name: 'response_options',
  schema: 'response',
})
@Index(
  'IDX_response_options_option_id',
  ['optionId'],
)
export class ResponseOption {
  @PrimaryColumn({
    name: 'response_id',
    type: 'uuid',
  })
  responseId: string;

  @ManyToOne(() => Response, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'response_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName:
      'FK_response_options_response',
  })
  response: Response;

  @PrimaryColumn({
    name: 'option_id',
    type: 'uuid',
  })
  optionId: string;
}