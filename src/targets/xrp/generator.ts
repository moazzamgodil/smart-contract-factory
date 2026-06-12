import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR } from "../../core/ir.js";

export class XrpGenerator extends TargetGenerator {
  readonly extension = ".c";

  render(contract: ContractIR): string {
    return `#include <stdint.h>
#define GUARD(maxiter) _g(__LINE__, (maxiter)+1)
extern int32_t _g (uint32_t id, uint32_t maxiter);
extern int64_t accept (uint32_t read_ptr, uint32_t read_len, int64_t error_code);
extern int64_t rollback (uint32_t read_ptr, uint32_t read_len, int64_t error_code);

// Generated XRPL Hook skeleton for ${contract.name}
int64_t hook(uint32_t ctx)
{
    _g(__LINE__, 1);
    // TODO: map SmartContractFactory IR into XRPL Hook business rules.
    // Hooks are WebAssembly modules compiled from C.
    accept(0, 0, 0);
    return 0;
}
`;
  }
}
