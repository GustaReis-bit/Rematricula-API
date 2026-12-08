import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, PrimaryColumn } from 'typeorm';

export type SituacaoJanela = 'AGUARDANDO' | 'ABERTA' | 'ENCERRADA';

/**
 * Período letivo e sua janela de rematrícula.
 * Apenas um período é o "atual"; é nele que os alunos podem se matricular, dentro da janela.
 */
@Entity('periodos_letivos')
export class PeriodoLetivo {
  @ApiProperty({ example: '2026.1', description: 'Ano.semestre' })
  @PrimaryColumn({ length: 6 })
  codigo: string;

  @ApiProperty({ example: '2026-01-20T00:00:00-03:00' })
  @Column({ name: 'inicio_rematricula', type: 'timestamptz' })
  inicioRematricula: Date;

  @ApiProperty({ example: '2026-02-10T23:59:59-03:00' })
  @Column({ name: 'fim_rematricula', type: 'timestamptz' })
  fimRematricula: Date;

  @ApiProperty({ description: 'Período em que a rematrícula acontece (apenas um)' })
  @Column({ default: false })
  atual: boolean;

  @ApiProperty({
    example: 360,
    nullable: true,
    description: 'Carga horária máxima que cada aluno pode cursar no período, em horas. null = sem limite',
  })
  @Column({ name: 'carga_horaria_maxima', type: 'int', nullable: true })
  cargaHorariaMaxima: number | null;

  /** Calculado pelo relógio do servidor: antes, durante ou depois da janela. */
  @ApiProperty({ enum: ['AGUARDANDO', 'ABERTA', 'ENCERRADA'], example: 'ABERTA' })
  situacaoJanela?: SituacaoJanela;

  /** Calculado: é o período atual e agora está dentro da janela. */
  @ApiProperty({ example: true })
  rematriculaAberta?: boolean;
}
