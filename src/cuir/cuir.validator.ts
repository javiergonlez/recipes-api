type Cuir = {
  number: string;
  //
  platform: number;
  repository: number;
  jurisdiction: number;
  jurisdictionName: string;
  typeNumber: number;
  type: number;
  typeName: string;
  subtype: number;
  subtypeName: string;
  group: string;
  itemNumber: number;
};

const typeNameMap: Map<number, string> = new Map<number, string>([
  [1, 'Prescripcion de medicamento'],
  [2, 'Prescripcion de dispositivo'],
  [3, 'Prescripcion de estudios complementarios, practicas y/o procedimientos'],
]);

const medicineSubtypeNameMap: Map<number, string> = new Map<number, string>([
  [1, 'Expendio libre'],
  [2, 'Expendio bajo receta'],
  [3, 'Expendio bajo receta archivada'],
  [4, 'Expendio legalmente restringido'],
]);

const subtypeNameMap: Map<number, string> = new Map<number, string>([
  ...medicineSubtypeNameMap.entries(),
  [0, 'No aplica'],
]);

const jurisdictionNameMap: Map<number, string> = new Map<number, string>([
  [2, 'Ciudad Autonoma de Buenos Aires'],
  [6, 'Provincia de Buenos Aires'],
  [10, 'Provincia de Catamarca'],
  [14, 'Provincia de Cordoba'],
  [18, 'Provincia de Corrientes'],
  [22, 'Provincia del Chaco'],
  [26, 'Provincia de Chubut'],
  [30, 'Provincia de Entre Rios'],
  [34, 'Provincia de Formosa'],
  [38, 'Provincia de Jujuy'],
  [42, 'Provincia de La Pampa'],
  [46, 'Provincia de La Rioja'],
  [50, 'Provincia de Mendoza'],
  [54, 'Provincia de Misiones'],
  [58, 'Provincia del Neuquen'],
  [62, 'Provincia de Rio Negro'],
  [66, 'Provincia de Salta'],
  [70, 'Provincia de San Juan'],
  [74, 'Provincia de San Luis'],
  [78, 'Provincia de Santa Cruz'],
  [82, 'Provincia de Santa Fe'],
  [86, 'Provincia de Santiago del Estero'],
  [90, 'Provincia de Tucuman'],
  [94, 'Provincia de Tierra del Fuego, Antartida, e Islas del Atlantico Sur'],
]);

const parseCuir = (cuir: unknown): Cuir => {
  if ('string' !== typeof cuir) {
    throw new Error(`Expected string ${typeof cuir} given`);
  }
  const match: RegExpExecArray | null =
    /^(?<platform>\d{4})(?<repository>\d{4})(?<jurisdiction>\d{2})(?<type>\d{2})(?<subtype>\d{2})(?<group>\d{25})(?<itemNumber>\d{2})$/gi.exec(
      cuir,
    );

  if (null === match) {
    console.log(match);
    throw new Error('Input does not match');
  }

  if (undefined === match.groups) {
    console.log(match.groups);
    throw new Error('Input does not match');
  }

  const platform: number = Number.parseInt(
    match.groups['platform'] as string,
    10,
  );

  const repository: number = Number.parseInt(
    match.groups['repository'] as string,
    10,
  );
  const jurisdiction: number = Number.parseInt(
    match.groups['jurisdiction'] as string,
    10,
  );
  const type: number = Number.parseInt(match.groups['type'] as string, 10);
  const subtype: number = Number.parseInt(
    match.groups['subtype'] as string,
    10,
  );
  const group: string = match.groups['group'] as string;
  const itemNumber: number = Number.parseInt(
    match.groups['itemNumber'] as string,
    10,
  );

  if (!typeNameMap.has(type)) {
    throw new Error(`Unrecognized type ${type.toString(10)}`);
  }
  if (1 === type) {
    if (!medicineSubtypeNameMap.has(subtype)) {
      throw new Error(
        `Unrecognized subtype ${subtype.toString(10)} for type ${type.toString(10)}`,
      );
    }
  } else {
    if (subtype !== 0) {
      throw new Error(
        `Unrecognized subtype ${subtype.toString(10)} for type ${type.toString(10)}`,
      );
    }
  }
  if (!jurisdictionNameMap.has(jurisdiction)) {
    throw new Error(`Unrecognized jurisdiction ${jurisdiction.toString(10)}`);
  }

  return {
    number: cuir,
    //
    platform,
    repository,
    jurisdiction,
    jurisdictionName: jurisdictionNameMap.get(jurisdiction) as string,
    typeNumber: type * 100 + subtype,
    type,
    typeName: typeNameMap.get(type) as string,
    subtype,
    subtypeName: subtypeNameMap.get(subtype) as string,
    group,
    itemNumber,
  };
};

const buildCuir: (cuir: Cuir) => string = (cuir: Cuir): string =>
  [
    cuir.platform.toString(10).padStart(4, '0'),
    cuir.repository.toString(10).padStart(4, '0'),
    cuir.jurisdiction.toString(10).padStart(2, '0'),
    cuir.type.toString(10).padStart(2, '0'),
    cuir.subtype.toString(10).padStart(2, '0'),
    cuir.group.padStart(25, '0'),
    cuir.itemNumber.toString(10).padStart(2, '0'),
  ].join('');

export type { Cuir };

export { parseCuir, buildCuir };
