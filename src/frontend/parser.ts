import { readFileSync } from "node:fs";
import { basename } from "node:path";
import ts from "typescript";
import { Contract, type ContractInstance } from "../core/contract.js";
import type { ContractType, ParameterDefinition } from "../core/types.js";
import { Types } from "../core/types.js";
import { ValidationError } from "../core/errors.js";
import type { FunctionOptions, Statement, Target } from "../core/ir.js";

const scriptKindFromPath = (filePath: string): ts.ScriptKind => {
  if (filePath.endsWith(".ts") || filePath.endsWith(".mts")) {
    return ts.ScriptKind.TS;
  }
  if (filePath.endsWith(".jsx")) {
    return ts.ScriptKind.JSX;
  }
  if (filePath.endsWith(".tsx")) {
    return ts.ScriptKind.TSX;
  }
  return ts.ScriptKind.JS;
};

const stripExtension = (value: string): string => value.replace(/\.[^.]+$/u, "");

const primitiveAliases: Record<string, ContractType> = {
  bool: Types.Bool,
  boolean: Types.Bool,
  string: Types.String,
  address: Types.Address,
  bytes: Types.Bytes,
  bytes32: Types.Bytes32,
  u8: Types.UInt8,
  uint8: Types.UInt8,
  u16: Types.UInt16,
  uint16: Types.UInt16,
  u32: Types.UInt32,
  uint32: Types.UInt32,
  u64: Types.UInt64,
  uint64: Types.UInt64,
  u128: Types.UInt128,
  uint128: Types.UInt128,
  u256: Types.UInt256,
  uint256: Types.UInt256,
  i8: Types.Int8,
  int8: Types.Int8,
  i16: Types.Int16,
  int16: Types.Int16,
  i32: Types.Int32,
  int32: Types.Int32,
  i64: Types.Int64,
  int64: Types.Int64,
  i128: Types.Int128,
  int128: Types.Int128,
  i256: Types.Int256,
  int256: Types.Int256
};

const isStringLiteralLike = (node: ts.Node): node is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral =>
  ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);

const getObjectProperty = (node: ts.ObjectLiteralExpression, name: string): ts.ObjectLiteralElementLike | undefined =>
  node.properties.find((property) => {
    if (ts.isPropertyAssignment(property) || ts.isMethodDeclaration(property) || ts.isShorthandPropertyAssignment(property)) {
      const propertyName = property.name;
      return propertyName !== undefined && ts.isIdentifier(propertyName) && propertyName.text === name;
    }
    return false;
  });

const expressionToLiteral = (node: ts.Expression): string | number | boolean | undefined => {
  if (isStringLiteralLike(node)) {
    return node.text;
  }
  if (ts.isNumericLiteral(node)) {
    return Number(node.text);
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) {
    return true;
  }
  if (node.kind === ts.SyntaxKind.FalseKeyword) {
    return false;
  }
  return undefined;
};

const parseTypeName = (value: string): ContractType => {
  const normalized = value.trim().toLowerCase();
  if (primitiveAliases[normalized]) {
    return primitiveAliases[normalized];
  }

  const mappingMatch = /^mapping<(.+),(.+)>$/u.exec(normalized);
  if (mappingMatch) {
    return Types.Mapping(parseTypeName(mappingMatch[1]!.trim()), parseTypeName(mappingMatch[2]!.trim()));
  }

  const genericArrayMatch = /^array<(.+)>$/u.exec(normalized);
  if (genericArrayMatch) {
    return Types.Array(parseTypeName(genericArrayMatch[1]!.trim()));
  }

  const bracketArrayMatch = /^(.+)\[\]$/u.exec(normalized);
  if (bracketArrayMatch) {
    return Types.Array(parseTypeName(bracketArrayMatch[1]!.trim()));
  }

  return Types.Struct(value.trim(), []);
};

const parseTypeFromTypeNode = (node: ts.TypeNode | undefined): ContractType => {
  if (!node) {
    throw new ValidationError("Type annotation is required in class/frontend mode");
  }

  if (ts.isTypeReferenceNode(node)) {
    const name = node.typeName.getText();
    if (name === "Mapping" && node.typeArguments?.length === 2) {
      return Types.Mapping(
        parseTypeFromTypeNode(node.typeArguments[0]),
        parseTypeFromTypeNode(node.typeArguments[1])
      );
    }
    if (name === "Array" && node.typeArguments?.length === 1) {
      return Types.Array(parseTypeFromTypeNode(node.typeArguments[0]));
    }
    return parseTypeName(name);
  }

  if (ts.isArrayTypeNode(node)) {
    return Types.Array(parseTypeFromTypeNode(node.elementType));
  }

  return parseTypeName(node.getText());
};

const parseDslTypeExpression = (node: ts.Expression): ContractType => {
  if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "Types") {
    return parseTypeName(node.name.text);
  }

  if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === "Types") {
    const fn = node.expression.name.text;
    if (fn === "Mapping" && node.arguments.length === 2) {
      return Types.Mapping(parseDslTypeExpression(node.arguments[0]!), parseDslTypeExpression(node.arguments[1]!));
    }
    if (fn === "Array" && (node.arguments.length === 1 || node.arguments.length === 2)) {
      const sizeArg = node.arguments[1];
      const size = sizeArg && ts.isNumericLiteral(sizeArg) ? Number(sizeArg.text) : undefined;
      return Types.Array(parseDslTypeExpression(node.arguments[0]!), size);
    }
    const firstArg = node.arguments[0];
    const secondArg = node.arguments[1];
    if (fn === "Enum" && firstArg && secondArg && isStringLiteralLike(firstArg) && ts.isArrayLiteralExpression(secondArg)) {
      return Types.Enum(firstArg.text, secondArg.elements.map((element) => {
        if (!isStringLiteralLike(element)) {
          throw new ValidationError("Enum values must be string literals");
        }
        return element.text;
      }));
    }
    if (fn === "Struct" && firstArg && secondArg && isStringLiteralLike(firstArg) && ts.isArrayLiteralExpression(secondArg)) {
      const fields = secondArg.elements.map((element) => {
        if (!ts.isObjectLiteralExpression(element)) {
          throw new ValidationError("Struct fields must be object literals");
        }
        const nameProperty = getObjectProperty(element, "name");
        const typeProperty = getObjectProperty(element, "type");
        if (!nameProperty || !typeProperty || !ts.isPropertyAssignment(nameProperty) || !ts.isPropertyAssignment(typeProperty) || !isStringLiteralLike(nameProperty.initializer)) {
          throw new ValidationError("Struct fields must have name and type");
        }
        return {
          name: nameProperty.initializer.text,
          type: parseDslTypeExpression(typeProperty.initializer)
        };
      });
      return Types.Struct(firstArg.text, fields);
    }
  }

  throw new ValidationError(`Unsupported type expression: ${node.getText()}`);
};

const buildRefString = (node: ts.Expression): string | undefined => {
  if (ts.isIdentifier(node)) {
    return node.text;
  }
  if (node.kind === ts.SyntaxKind.ThisKeyword) {
    return "this";
  }
  if (ts.isPropertyAccessExpression(node)) {
    const base = buildRefString(node.expression);
    if (!base) {
      return undefined;
    }
    if (base === "this") {
      return node.name.text;
    }
    return `${base}.${node.name.text}`;
  }
  if (ts.isElementAccessExpression(node)) {
    const base = buildRefString(node.expression);
    const index = node.argumentExpression ? buildRefString(node.argumentExpression) ?? node.argumentExpression.getText() : undefined;
    if (!base || !index) {
      return undefined;
    }
    if (base === "this") {
      return index;
    }
    return `${base}[${index}]`;
  }
  return undefined;
};

const parseBinaryOperator = (kind: ts.SyntaxKind): string | undefined => {
  switch (kind) {
    case ts.SyntaxKind.PlusToken:
      return "+";
    case ts.SyntaxKind.MinusToken:
      return "-";
    case ts.SyntaxKind.AsteriskToken:
      return "*";
    case ts.SyntaxKind.SlashToken:
      return "/";
    case ts.SyntaxKind.PercentToken:
      return "%";
    case ts.SyntaxKind.GreaterThanToken:
      return ">";
    case ts.SyntaxKind.GreaterThanEqualsToken:
      return ">=";
    case ts.SyntaxKind.LessThanToken:
      return "<";
    case ts.SyntaxKind.LessThanEqualsToken:
      return "<=";
    case ts.SyntaxKind.EqualsEqualsToken:
    case ts.SyntaxKind.EqualsEqualsEqualsToken:
      return "==";
    case ts.SyntaxKind.ExclamationEqualsToken:
    case ts.SyntaxKind.ExclamationEqualsEqualsToken:
      return "!=";
    default:
      return undefined;
  }
};

const expressionToIr = (node: ts.Expression): any => {
  const literal = expressionToLiteral(node);
  if (literal !== undefined) {
    return { kind: "literal", value: literal };
  }

  const ref = buildRefString(node);
  if (ref && ref !== "this") {
    return { kind: "ref", value: ref };
  }

  if (ts.isParenthesizedExpression(node)) {
    return expressionToIr(node.expression);
  }

  if (ts.isBinaryExpression(node)) {
    const operator = parseBinaryOperator(node.operatorToken.kind);
    if (operator) {
      return {
        kind: "binary",
        operator,
        left: expressionToIr(node.left),
        right: expressionToIr(node.right)
      };
    }
  }

  if (ts.isCallExpression(node)) {
    if (ts.isPropertyAccessExpression(node.expression)) {
      const receiver = node.expression.expression;
      const method = node.expression.name.text;
      if (ts.isIdentifier(receiver) && receiver.text === "ctx") {
        if (["sender", "value", "timestamp", "blockNumber", "chainId"].includes(method)) {
          return { kind: "call", callee: method, args: [] };
        }
        if (["add", "sub", "mul", "div", "mod"].includes(method) && node.arguments.length === 2) {
          const operatorMap: Record<string, string> = {
            add: "+",
            sub: "-",
            mul: "*",
            div: "/",
            mod: "%"
          };
          return {
            kind: "binary",
            operator: operatorMap[method]!,
            left: expressionToIr(node.arguments[0]!),
            right: expressionToIr(node.arguments[1]!)
          };
        }
        if (["eq", "neq", "gt", "gte", "lt", "lte"].includes(method) && node.arguments.length === 2) {
          const operatorMap: Record<string, string> = {
            eq: "==",
            neq: "!=",
            gt: ">",
            gte: ">=",
            lt: "<",
            lte: "<="
          };
          return {
            kind: "binary",
            operator: operatorMap[method]!,
            left: expressionToIr(node.arguments[0]!),
            right: expressionToIr(node.arguments[1]!)
          };
        }
      }

      if (["eq", "neq", "gt", "gte", "lt", "lte"].includes(method) && node.arguments.length === 1) {
        const operatorMap: Record<string, string> = {
          eq: "==",
          neq: "!=",
          gt: ">",
          gte: ">=",
          lt: "<",
          lte: "<="
        };
        return {
          kind: "binary",
          operator: operatorMap[method]!,
          left: expressionToIr(receiver),
          right: expressionToIr(node.arguments[0]!)
        };
      }
    }
    return { kind: "raw", raw: node.getText() };
  }

  return { kind: "raw", raw: node.getText() };
};

const parseBlockStatements = (block: ts.Block | ts.ConciseBody): Statement[] => {
  if (!ts.isBlock(block)) {
    return [{ kind: "return", value: expressionToIr(block) }];
  }

  const statements: Statement[] = [];
  for (const statement of block.statements) {
    statements.push(...parseStatement(statement));
  }
  return statements;
};

const parseStatement = (statement: ts.Statement): Statement[] => {
  if (ts.isExpressionStatement(statement)) {
    const expression = statement.expression;

    if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const target = buildRefString(expression.left);
      if (!target) {
        throw new ValidationError(`Unsupported assignment target: ${expression.left.getText()}`);
      }
      return [{ kind: "assign", target, value: expressionToIr(expression.right) }];
    }

    if (ts.isCallExpression(expression) && ts.isPropertyAccessExpression(expression.expression)) {
      const receiver = expression.expression.expression;
      const method = expression.expression.name.text;
      if (ts.isIdentifier(receiver) && receiver.text === "ctx") {
        if (method === "require" && expression.arguments.length >= 2 && expression.arguments[0] && expression.arguments[1] && isStringLiteralLike(expression.arguments[1])) {
          return [{
            kind: "require",
            condition: expressionToIr(expression.arguments[0]),
            message: expression.arguments[1].text
          }];
        }
        if (method === "assert" && expression.arguments.length >= 1 && expression.arguments[0]) {
          return [expression.arguments[1] && isStringLiteralLike(expression.arguments[1])
            ? {
                kind: "assert",
                condition: expressionToIr(expression.arguments[0]),
                message: expression.arguments[1].text
              }
            : {
                kind: "assert",
                condition: expressionToIr(expression.arguments[0])
              }];
        }
        if (method === "revert" && expression.arguments[0] && isStringLiteralLike(expression.arguments[0])) {
          return [{ kind: "revert", message: expression.arguments[0].text }];
        }
        if (method === "transferNative" && expression.arguments.length === 2 && expression.arguments[0] && expression.arguments[1]) {
          return [{
            kind: "transfer_native",
            to: expressionToIr(expression.arguments[0]),
            amount: expressionToIr(expression.arguments[1])
          }];
        }
        if (method === "emit" && expression.arguments.length === 2 && expression.arguments[0] && expression.arguments[1] && isStringLiteralLike(expression.arguments[0]) && ts.isObjectLiteralExpression(expression.arguments[1])) {
          const payload = expression.arguments[1];
          const data = Object.fromEntries(payload.properties.map((property) => {
            if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name)) {
              throw new ValidationError("Event payloads must use simple object properties");
            }
            return [property.name.text, expressionToIr(property.initializer)];
          }));
          return [{
            kind: "emit",
            eventName: expression.arguments[0].text,
            data
          }];
        }
      }
    }

    return [{ kind: "expression", expression: expressionToIr(expression) }];
  }

  if (ts.isReturnStatement(statement)) {
    return [statement.expression ? { kind: "return", value: expressionToIr(statement.expression) } : { kind: "return" }];
  }

  if (ts.isBreakStatement(statement)) {
    return [{ kind: "break" }];
  }

  if (ts.isContinueStatement(statement)) {
    return [{ kind: "continue" }];
  }

  if (ts.isThrowStatement(statement) && statement.expression && ts.isNewExpression(statement.expression) && ts.isIdentifier(statement.expression.expression) && statement.expression.expression.text === "Error" && statement.expression.arguments?.[0] && isStringLiteralLike(statement.expression.arguments[0])) {
    return [{ kind: "revert", message: statement.expression.arguments[0].text }];
  }

  if (ts.isIfStatement(statement)) {
    const then = parseStatementBlockOrSingle(statement.thenStatement);
    const elseIf: Array<{ condition: any; body: Statement[] }> = [];
    let elseBranch: Statement[] | undefined;

    if (statement.elseStatement) {
      if (ts.isIfStatement(statement.elseStatement)) {
        elseIf.push({
          condition: expressionToIr(statement.elseStatement.expression),
          body: parseStatementBlockOrSingle(statement.elseStatement.thenStatement)
        });
        if (statement.elseStatement.elseStatement) {
          elseBranch = parseStatementBlockOrSingle(statement.elseStatement.elseStatement);
        }
      } else {
        elseBranch = parseStatementBlockOrSingle(statement.elseStatement);
      }
    }

    return [elseBranch
      ? { kind: "if", condition: expressionToIr(statement.expression), then, elseIf, elseBranch }
      : { kind: "if", condition: expressionToIr(statement.expression), then, elseIf }];
  }

  if (ts.isWhileStatement(statement)) {
    return [{
      kind: "while",
      condition: expressionToIr(statement.expression),
      body: parseStatementBlockOrSingle(statement.statement)
    }];
  }

  if (ts.isForStatement(statement)) {
    const init = statement.initializer && ts.isBinaryExpression(statement.initializer)
      ? parseStatement(ts.factory.createExpressionStatement(statement.initializer))[0]
      : undefined;
    const step = statement.incrementor && ts.isBinaryExpression(statement.incrementor)
      ? parseStatement(ts.factory.createExpressionStatement(statement.incrementor))[0]
      : undefined;
    return [init || statement.condition || step
      ? {
          kind: "for",
          ...(init ? { init } : {}),
          ...(statement.condition ? { condition: expressionToIr(statement.condition) } : {}),
          ...(step ? { step } : {}),
          body: parseStatementBlockOrSingle(statement.statement)
        }
      : {
          kind: "for",
          body: parseStatementBlockOrSingle(statement.statement)
        }];
  }

  return [];
};

const parseStatementBlockOrSingle = (statement: ts.Statement): Statement[] =>
  ts.isBlock(statement) ? parseBlockStatements(statement) : parseStatement(statement);

const parseParameterDefinitionsFromArray = (node: ts.ArrayLiteralExpression): ParameterDefinition[] =>
  node.elements.map((element) => {
    if (!ts.isObjectLiteralExpression(element)) {
      throw new ValidationError("Parameter definitions must be object literals");
    }
    const nameProperty = getObjectProperty(element, "name");
    const typeProperty = getObjectProperty(element, "type");
    if (!nameProperty || !typeProperty || !ts.isPropertyAssignment(nameProperty) || !ts.isPropertyAssignment(typeProperty) || !isStringLiteralLike(nameProperty.initializer) && !ts.isIdentifier(nameProperty.initializer)) {
      throw new ValidationError("Parameter definitions must include name and type");
    }
    return {
      name: isStringLiteralLike(nameProperty.initializer) ? nameProperty.initializer.text : nameProperty.initializer.text,
      type: parseDslTypeExpression(typeProperty.initializer)
    };
  });

const parseFunctionOptionsFromObject = (node: ts.ObjectLiteralExpression): FunctionOptions => {
  let options: FunctionOptions = {};
  for (const property of node.properties) {
    if (!(ts.isPropertyAssignment(property) || ts.isShorthandPropertyAssignment(property) || ts.isMethodDeclaration(property)) || !ts.isIdentifier(property.name)) {
      continue;
    }

    const key = property.name.text;
    const initializer = ts.isPropertyAssignment(property) ? property.initializer : undefined;
    if (key === "visibility" && initializer && isStringLiteralLike(initializer)) {
      options = { ...options, visibility: initializer.text as NonNullable<FunctionOptions["visibility"]> };
    }
    if (key === "payable" && initializer && initializer.kind === ts.SyntaxKind.TrueKeyword) {
      options.payable = true;
    }
    if (key === "view" && initializer && initializer.kind === ts.SyntaxKind.TrueKeyword) {
      options.view = true;
    }
    if (key === "pure" && initializer && initializer.kind === ts.SyntaxKind.TrueKeyword) {
      options.pure = true;
    }
    if (key === "params" && initializer && ts.isArrayLiteralExpression(initializer)) {
      options.params = parseParameterDefinitionsFromArray(initializer);
    }
    if (key === "returns" && initializer && ts.isArrayLiteralExpression(initializer)) {
      options.returns = parseParameterDefinitionsFromArray(initializer);
    }
    if (key === "modifiers" && initializer && ts.isArrayLiteralExpression(initializer)) {
      options.modifiers = initializer.elements.map((element) => {
        if (!isStringLiteralLike(element)) {
          throw new ValidationError("Modifiers must be strings");
        }
        return element.text;
      });
    }
    if (key === "supportedTargets" && initializer && ts.isArrayLiteralExpression(initializer)) {
      options.supportedTargets = initializer.elements.map((element) => {
        if (!isStringLiteralLike(element)) {
          throw new ValidationError("supportedTargets must be strings");
        }
        return element.text as Target;
      });
    }
  }
  return options;
};

const parseStateOptions = (node: ts.ObjectLiteralExpression): Record<string, unknown> => {
  const options: Record<string, unknown> = {};
  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name)) {
      continue;
    }
    const literal = expressionToLiteral(property.initializer);
    if (literal !== undefined) {
      options[property.name.text] = literal;
    }
  }
  return options;
};

const parseDslContract = (sourceFile: ts.SourceFile): ContractInstance | undefined => {
  let contractVarName: string | undefined;
  let contract: ContractInstance | undefined;

  for (const statement of sourceFile.statements) {
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer || !ts.isNewExpression(declaration.initializer)) {
          continue;
        }
        if (!ts.isIdentifier(declaration.initializer.expression) || declaration.initializer.expression.text !== "Contract") {
          continue;
        }
        const optionsArg = declaration.initializer.arguments?.[0];
        if (!optionsArg || !ts.isObjectLiteralExpression(optionsArg)) {
          throw new ValidationError("Contract constructor requires an options object");
        }
        const nameProperty = getObjectProperty(optionsArg, "name");
        const targetProperty = getObjectProperty(optionsArg, "target");
        if (!nameProperty || !ts.isPropertyAssignment(nameProperty) || !isStringLiteralLike(nameProperty.initializer)) {
          throw new ValidationError("Contract options must include a string name");
        }
        const target = targetProperty && ts.isPropertyAssignment(targetProperty) && isStringLiteralLike(targetProperty.initializer)
          ? targetProperty.initializer.text as Target
          : undefined;
        contractVarName = declaration.name.text;
        contract = new Contract({ name: nameProperty.initializer.text, ...(target ? { target } : {}) });
      }
    }
  }

  if (!contractVarName || !contract) {
    return undefined;
  }

  for (const statement of sourceFile.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isCallExpression(statement.expression) || !ts.isPropertyAccessExpression(statement.expression.expression)) {
      continue;
    }
    const receiver = statement.expression.expression.expression;
    const method = statement.expression.expression.name.text;
    if (!ts.isIdentifier(receiver) || receiver.text !== contractVarName) {
      continue;
    }
    const args = statement.expression.arguments;
    const arg0 = args[0];
    const arg1 = args[1];
    const arg2 = args[2];
    if (method === "state" && arg0 && arg1 && isStringLiteralLike(arg0)) {
      const type = parseDslTypeExpression(arg1);
      const options = arg2 && ts.isObjectLiteralExpression(arg2) ? parseStateOptions(arg2) : {};
      contract.state(arg0.text, type, options as never);
    }
    if (method === "event" && arg0 && arg1 && isStringLiteralLike(arg0) && ts.isArrayLiteralExpression(arg1)) {
      contract.event(arg0.text, parseParameterDefinitionsFromArray(arg1));
    }
    if (method === "inherit") {
      contract.inherit(...args.map((arg) => {
        if (!isStringLiteralLike(arg)) {
          throw new ValidationError("inherit expects string names");
        }
        return arg.text;
      }));
    }
    if (method === "constructor" && arg0 && (ts.isArrowFunction(arg0) || ts.isFunctionExpression(arg0))) {
      const params = arg1 && ts.isArrayLiteralExpression(arg1) ? parseParameterDefinitionsFromArray(arg1) : [];
      const callback = arg0;
      contract.constructor((ctx) => {
        for (const parsed of parseBlockStatements(callback.body)) {
          ctx.push(parsed);
        }
      }, params);
    }
    if (method === "modifier" && arg0 && arg1 && arg2 && isStringLiteralLike(arg0) && ts.isArrayLiteralExpression(arg1) && (ts.isArrowFunction(arg2) || ts.isFunctionExpression(arg2))) {
      const params = parseParameterDefinitionsFromArray(arg1);
      const callback = arg2;
      contract.modifier(arg0.text, params, (ctx) => {
        for (const parsed of parseBlockStatements(callback.body)) {
          ctx.push(parsed);
        }
      });
    }
    if (method === "function" && arg0 && arg1 && arg2 && isStringLiteralLike(arg0) && ts.isObjectLiteralExpression(arg1) && (ts.isArrowFunction(arg2) || ts.isFunctionExpression(arg2))) {
      const options = parseFunctionOptionsFromObject(arg1);
      const callback = arg2;
      contract.function(arg0.text, options, (ctx) => {
        for (const parsed of parseBlockStatements(callback.body)) {
          ctx.push(parsed);
        }
      });
    }
  }

  return contract;
};

const parseEventSchema = (node: ts.ObjectLiteralExpression): ParameterDefinition[] =>
  node.properties.map((property) => {
    if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name)) {
      throw new ValidationError("Event definitions must use simple object properties");
    }
    const initializer = property.initializer;
    if (isStringLiteralLike(initializer)) {
      return { name: property.name.text, type: parseTypeName(initializer.text) };
    }
    if (ts.isIdentifier(initializer)) {
      return { name: property.name.text, type: parseTypeName(initializer.text) };
    }
    throw new ValidationError("Unsupported event schema type");
  });

const parseClassContract = (sourceFile: ts.SourceFile, filePath: string): ContractInstance | undefined => {
  const classDeclaration = sourceFile.statements.find((statement): statement is ts.ClassDeclaration =>
    ts.isClassDeclaration(statement) &&
    (statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword) ?? true)
  );

  if (!classDeclaration) {
    return undefined;
  }

  const className = classDeclaration.name?.text ?? stripExtension(basename(filePath));
  let target: Target | undefined;

  for (const member of classDeclaration.members) {
    if (ts.isPropertyDeclaration(member) && member.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.StaticKeyword) && member.name && ts.isIdentifier(member.name) && member.name.text === "target" && member.initializer && isStringLiteralLike(member.initializer)) {
      target = member.initializer.text as Target;
    }
  }

  const contract = new Contract({ name: className, ...(target ? { target } : {}) });

  for (const member of classDeclaration.members) {
    if (ts.isPropertyDeclaration(member) && member.name && ts.isIdentifier(member.name) && !member.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.StaticKeyword)) {
      const options: Record<string, unknown> = {};
      if (member.initializer) {
        const initialValue = expressionToLiteral(member.initializer);
        if (initialValue !== undefined) {
          options.initialValue = { kind: "literal", value: initialValue };
        }
      }
      contract.state(member.name.text, parseTypeFromTypeNode(member.type), options as never);
    }

    if (ts.isPropertyDeclaration(member) && member.name && ts.isIdentifier(member.name) && member.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.StaticKeyword) && member.name.text === "events" && member.initializer && ts.isObjectLiteralExpression(member.initializer)) {
      for (const property of member.initializer.properties) {
        if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name) || !ts.isObjectLiteralExpression(property.initializer)) {
          continue;
        }
        contract.event(property.name.text, parseEventSchema(property.initializer));
      }
    }

    if (ts.isConstructorDeclaration(member) && member.body) {
      const body = member.body;
      contract.constructor((ctx) => {
        for (const parsed of parseBlockStatements(body)) {
          ctx.push(parsed);
        }
      }, []);
    }

    if (ts.isMethodDeclaration(member) && member.body && member.name && ts.isIdentifier(member.name) && member.name.text !== "constructor") {
      const body = member.body;
      const params = member.parameters
        .filter((parameter, index) => index > 0)
        .map((parameter) => {
          if (!ts.isIdentifier(parameter.name)) {
            throw new ValidationError("Method parameters must be simple identifiers");
          }
          return {
            name: parameter.name.text,
            type: parseTypeFromTypeNode(parameter.type)
          };
        });

      let options: FunctionOptions = { visibility: "public" };
      if (params.length > 0) {
        options = { ...options, params };
      }

      if (member.type) {
        options = { ...options, returns: [{ name: "result", type: parseTypeFromTypeNode(member.type) }] };
      }

      contract.function(member.name.text, options, (ctx) => {
        for (const parsed of parseBlockStatements(body)) {
          ctx.push(parsed);
        }
      });
    }
  }

  return contract;
};

export const loadContractFromEntry = (filePath: string): ContractInstance => {
  const sourceText = readFileSync(filePath, "utf8");
  const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, scriptKindFromPath(filePath));
  const dslContract = parseDslContract(sourceFile);
  if (dslContract) {
    return dslContract;
  }
  const classContract = parseClassContract(sourceFile, filePath);
  if (classContract) {
    return classContract;
  }
  throw new ValidationError(`Unable to infer contract from ${filePath}. Supported entry styles are DSL files using new Contract(...) and constrained class-based files.`);
};
