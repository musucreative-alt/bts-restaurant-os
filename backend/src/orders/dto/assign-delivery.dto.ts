import { IsNotEmpty, IsString } from 'class-validator';

export class AssignDeliveryDto {
  @IsNotEmpty()
  @IsString()
  deliveryPartnerId: string;
}
