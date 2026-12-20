import {
  BaseError,
  ContractFunctionRevertedError,
  UserRejectedRequestError,
} from "viem";

const REVERT_MESSAGES: Record<string, string> = {
  ERC20InsufficientBalance: "Insufficient ASDT balance.",
  ERC20InsufficientAllowance: "Allowance is too low for this transfer.",
  ERC20InvalidReceiver: "Invalid recipient address.",
  ERC20InvalidSpender: "Invalid spender address.",
  ERC20InvalidSender: "Invalid sender address.",
  ERC20InvalidApprover: "Invalid approver address.",
};

/** Turns wallet / RPC / revert errors into a short, human-readable message. */
export function describeError(error: unknown): string {
  if (error instanceof BaseError) {
    const rejected = error.walk((e) => e instanceof UserRejectedRequestError);
    if (rejected || /user (rejected|denied)/i.test(error.details ?? "")) {
      return "You rejected the request in your wallet.";
    }
    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName;
      if (name && REVERT_MESSAGES[name]) return REVERT_MESSAGES[name];
      if (revert.reason) return `Reverted: ${revert.reason}`;
    }
    return error.shortMessage || error.message;
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}
