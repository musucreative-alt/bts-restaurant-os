import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum WhatsAppProvider {
  MOCK = 'mock',
  CUSTOM = 'custom',
}

@Entity('whatsapp_config')
export class WhatsAppConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: WhatsAppProvider.MOCK })
  provider: string;

  @Column({ nullable: true })
  apiEndpoint: string;

  @Column({ nullable: true })
  apiKey: string;

  @Column({ default: 'Your order {{orderNumber}} has been confirmed. Thank you!' })
  templateOrderConfirmed: string;

  @Column({ default: 'Sorry, your order {{orderNumber}} could not be accepted. Reason: {{reason}}' })
  templateOrderRejected: string;

  @Column({ default: 'Your order {{orderNumber}} is out for delivery.' })
  templateOrderOutForDelivery: string;

  @Column({ default: 'Your order {{orderNumber}} has been delivered. Enjoy your meal!' })
  templateOrderDelivered: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
