export class SmartContractFactoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SmartContractFactoryError";
  }
}

export class ValidationError extends SmartContractFactoryError {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export class UnsupportedFeatureError extends SmartContractFactoryError {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedFeatureError";
  }
}

export class ToolchainError extends SmartContractFactoryError {
  constructor(message: string) {
    super(message);
    this.name = "ToolchainError";
  }
}
