#[starknet::contract]
mod ledger {
    use starknet::ContractAddress;
    use starknet::get_block_number;
    use starknet::get_block_timestamp;
    use starknet::get_caller_address;
    use starknet::get_tx_info;

    #[storage]
    struct Storage {
        owner: ContractAddress,
        balances: LegacyMap::<ContractAddress, u256>,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    enum Event {
        BalanceUpdated: BalanceUpdated,
    }
    #[derive(Drop, starknet::Event)]
    struct BalanceUpdated {
        account: ContractAddress,
        amount: u256,
    }
    #[constructor]
    fn constructor(ref self: ContractState) {
      owner = get_caller_address();
    }
    fn credit(ref self: ContractState, account: ContractAddress, amount: u256) {
      balances[account] = balances[account] + amount;
      emit BalanceUpdated(account, amount);
    }
}