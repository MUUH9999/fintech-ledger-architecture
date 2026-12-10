import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma, EntryDirection, ApprovalStatus } from '@prisma/client';

export interface PostTransferDto {
  idempotencyKey: string;
  referenceCode: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amount: string;
  makerId: string;
  requiresChecker?: boolean;
}

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: any) {}

  async postDoubleEntryTransfer(dto: PostTransferDto) {
    const numericAmount = new Prisma.Decimal(dto.amount);
    if (numericAmount.lte(0)) {
      throw new BadRequestException('Transfer amount must be positive');
    }

    return this.prisma.$transaction(async (tx: any) => {
      const existing = await tx.journalTransaction.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
        include: { lines: true },
      });
      if (existing) return existing;

      const [firstId, secondId] = [dto.sourceAccountId, dto.destinationAccountId].sort();
      await tx.$queryRaw`SELECT id FROM "LedgerAccount" WHERE id IN (${firstId}, ${secondId}) FOR UPDATE`;

      const source = await tx.ledgerAccount.findUniqueOrThrow({ where: { id: dto.sourceAccountId } });
      if (new Prisma.Decimal(source.balance).lt(numericAmount)) {
        throw new BadRequestException('Insufficient available balance');
      }

      const status = dto.requiresChecker ? ApprovalStatus.PENDING_CHECKER : ApprovalStatus.APPROVED;

      const journal = await tx.journalTransaction.create({
        data: {
          idempotencyKey: dto.idempotencyKey,
          referenceCode: dto.referenceCode,
          description: `Transfer ${dto.referenceCode}`,
          status,
          makerId: dto.makerId,
          lines: {
            create: [
              { accountId: dto.sourceAccountId, direction: EntryDirection.DEBIT, amount: numericAmount },
              { accountId: dto.destinationAccountId, direction: EntryDirection.CREDIT, amount: numericAmount },
            ],
          },
        },
        include: { lines: true },
      });

      if (status === ApprovalStatus.APPROVED) {
        await tx.ledgerAccount.update({
          where: { id: dto.sourceAccountId },
          data: { balance: { decrement: numericAmount }, version: { increment: 1 } },
        });
        await tx.ledgerAccount.update({
          where: { id: dto.destinationAccountId },
          data: { balance: { increment: numericAmount }, version: { increment: 1 } },
        });
      }

      return journal;
    });
  }

  async approveTransfer(transactionId: string, checkerId: string) {
    return this.prisma.$transaction(async (tx: any) => {
      const journal = await tx.journalTransaction.findUniqueOrThrow({
        where: { id: transactionId },
        include: { lines: true },
      });

      if (journal.makerId === checkerId) {
        throw new ForbiddenException('Maker-checker violation: initiator cannot approve own transaction');
      }
      if (journal.status !== ApprovalStatus.PENDING_CHECKER) {
        throw new BadRequestException(`Invalid state transition from ${journal.status}`);
      }

      for (const line of journal.lines) {
        const delta = line.direction === EntryDirection.CREDIT ? line.amount : line.amount.negated();
        await tx.ledgerAccount.update({
          where: { id: line.accountId },
          data: { balance: { increment: delta }, version: { increment: 1 } },
        });
      }

      return tx.journalTransaction.update({
        where: { id: transactionId },
        data: { status: ApprovalStatus.APPROVED, checkerId },
      });
    });
  }
}
