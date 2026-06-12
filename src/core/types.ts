export type PrimitiveTypeName =
  | "bool"
  | "string"
  | "address"
  | "bytes"
  | "bytes32"
  | "u8"
  | "u16"
  | "u32"
  | "u64"
  | "u128"
  | "u256"
  | "i8"
  | "i16"
  | "i32"
  | "i64"
  | "i128"
  | "i256";

export type ContractType =
  | { kind: "primitive"; name: PrimitiveTypeName }
  | { kind: "mapping"; key: ContractType; value: ContractType }
  | { kind: "array"; item: ContractType; size?: number }
  | { kind: "struct"; name: string; fields: StructField[] }
  | { kind: "enum"; name: string; values: string[] };

export interface StructField {
  name: string;
  type: ContractType;
}

export interface ParameterDefinition {
  name: string;
  type: ContractType;
}

export const Types = {
  Bool: { kind: "primitive", name: "bool" } as ContractType,
  String: { kind: "primitive", name: "string" } as ContractType,
  Address: { kind: "primitive", name: "address" } as ContractType,
  Bytes: { kind: "primitive", name: "bytes" } as ContractType,
  Bytes32: { kind: "primitive", name: "bytes32" } as ContractType,
  UInt8: { kind: "primitive", name: "u8" } as ContractType,
  UInt16: { kind: "primitive", name: "u16" } as ContractType,
  UInt32: { kind: "primitive", name: "u32" } as ContractType,
  UInt64: { kind: "primitive", name: "u64" } as ContractType,
  UInt128: { kind: "primitive", name: "u128" } as ContractType,
  UInt256: { kind: "primitive", name: "u256" } as ContractType,
  Int8: { kind: "primitive", name: "i8" } as ContractType,
  Int16: { kind: "primitive", name: "i16" } as ContractType,
  Int32: { kind: "primitive", name: "i32" } as ContractType,
  Int64: { kind: "primitive", name: "i64" } as ContractType,
  Int128: { kind: "primitive", name: "i128" } as ContractType,
  Int256: { kind: "primitive", name: "i256" } as ContractType,
  Mapping: (key: ContractType, value: ContractType): ContractType => ({
    kind: "mapping",
    key,
    value
  }),
  Array: (item: ContractType, size?: number): ContractType => ({
    kind: "array",
    item,
    ...(size === undefined ? {} : { size })
  }),
  Struct: (name: string, fields: StructField[]): ContractType => ({
    kind: "struct",
    name,
    fields
  }),
  Enum: (name: string, values: string[]): ContractType => ({
    kind: "enum",
    name,
    values
  })
} as const;
