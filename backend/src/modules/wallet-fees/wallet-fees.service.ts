import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { WalletFeeSetting } from '../../entities/wallet-fee-setting.entity';
import { CreateWalletFeeSettingDto } from './dto/create-wallet-fee-setting.dto';
import { UpdateWalletFeeSettingDto } from './dto/update-wallet-fee-setting.dto';

@Injectable()
export class WalletFeesService {
  constructor(
    @InjectRepository(WalletFeeSetting)
    private readonly walletFeeSettingRepository: Repository<WalletFeeSetting>,
  ) {}

  private normalizePaymentMethod(paymentMethod: string): string {
    return (paymentMethod || '').trim().toLowerCase();
  }

  async create(dto: CreateWalletFeeSettingDto, userId?: number): Promise<WalletFeeSetting> {
    const paymentMethod = this.normalizePaymentMethod(dto.paymentMethod);
    if (!paymentMethod) {
      throw new BadRequestException('paymentMethod is required');
    }

    const existing = await this.walletFeeSettingRepository.findOne({ where: { payment_method: paymentMethod } });
    if (existing) {
      throw new BadRequestException(`Fee setting for ${paymentMethod} already exists`);
    }

    const setting = this.walletFeeSettingRepository.create({
      payment_method: paymentMethod,
      fee_percentage: dto.feePercentage,
      enabled: dto.enabled ?? true,
      created_by: userId,
      updated_by: userId,
    });

    return this.walletFeeSettingRepository.save(setting);
  }

  async update(id: number, dto: UpdateWalletFeeSettingDto, userId?: number): Promise<WalletFeeSetting> {
    const setting = await this.walletFeeSettingRepository.findOne({ where: { id } });
    if (!setting) {
      throw new NotFoundException('Wallet fee setting not found');
    }

    if (dto.paymentMethod !== undefined) {
      const normalized = this.normalizePaymentMethod(dto.paymentMethod);
      if (!normalized) {
        throw new BadRequestException('paymentMethod cannot be empty');
      }
      if (normalized !== setting.payment_method) {
        const exists = await this.walletFeeSettingRepository.findOne({ where: { payment_method: normalized } });
        if (exists) {
          throw new BadRequestException(`Fee setting for ${normalized} already exists`);
        }
      }
      setting.payment_method = normalized;
    }

    if (dto.feePercentage !== undefined) {
      setting.fee_percentage = dto.feePercentage;
    }

    if (dto.enabled !== undefined) {
      setting.enabled = dto.enabled;
    }

    if (userId !== undefined) {
      setting.updated_by = userId;
    }
    return this.walletFeeSettingRepository.save(setting);
  }

  async findAll(): Promise<WalletFeeSetting[]> {
    return this.walletFeeSettingRepository.find({
      where: { deleted_at: IsNull() },
      order: { payment_method: 'ASC' },
    });
  }

  async findByIdentifier(identifier: string): Promise<WalletFeeSetting> {
    const trimmed = (identifier || '').trim();
    if (!trimmed) {
      throw new BadRequestException('identifier is required');
    }

    const isNumericId = /^[0-9]+$/.test(trimmed);
    const setting = isNumericId
      ? await this.walletFeeSettingRepository.findOne({ where: { id: Number(trimmed) } })
      : await this.walletFeeSettingRepository.findOne({
          where: { payment_method: this.normalizePaymentMethod(trimmed) },
        });

    if (!setting) {
      throw new NotFoundException('Wallet fee setting not found');
    }
    return setting;
  }

  async getFeePercentage(paymentMethod: string): Promise<number> {
    const normalized = this.normalizePaymentMethod(paymentMethod);
    if (!normalized) {
      return 0;
    }
    const setting = await this.walletFeeSettingRepository.findOne({
      where: { payment_method: normalized },
    });
    if (!setting || !setting.enabled) {
      return 0;
    }
    return Number(setting.fee_percentage) || 0;
  }
}
