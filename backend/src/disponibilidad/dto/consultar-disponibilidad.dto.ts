
import {
    IsDateString,
    IsEnum,
    IsUUID,
    Matches,
    ValidateIf,
} from 'class-validator';

import { ModoAsignacion } from '../../generated/prisma/enums.js';

export class ConsultarDisponibilidadDto {
    @IsUUID()
    servicioId!: string;

    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    @IsDateString({ strict: true })
    fecha!: string;

    @IsEnum(ModoAsignacion)
    modoAsignacion!: ModoAsignacion;

    @ValidateIf(
        (dto) =>
            dto.modoAsignacion === ModoAsignacion.BARBERO_ELEGIDO ||
            dto.barberoId !== undefined,
    )
    @IsUUID()
    barberoId?: string;
}
