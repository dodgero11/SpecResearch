import { Injectable, NotFoundException } from '@nestjs/common';
import { DecisionType, Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';
import { PowerBiService } from './power-bi.service';

@Injectable()
export class DecisionService {
  constructor(private readonly prisma: PrismaService, private readonly powerBi: PowerBiService) {}

  async record(projectId: string, type: DecisionType, target: string, value: unknown) {
    const project = await this.prisma.researchProject.findUnique({ where: { id: projectId }, select: { id: true } });
    if (!project) throw new NotFoundException(`Project ${projectId} was not found`);
    const decision = await this.prisma.decisionLog.create({ data: { projectId, type, target, value: value as Prisma.InputJsonValue } });
    this.powerBi.publish({
      eventType: 'decision',
      projectId,
      decisionId: decision.id,
      status: type,
    });
    return decision;
  }

  list(projectId: string) {
    return this.prisma.decisionLog.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' } });
  }
}
