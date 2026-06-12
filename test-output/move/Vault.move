module smart_contract_factory::vault {
use std::signer;
use std::timestamp;

  struct VaultState has key {
    owner: address,
    total: u64,
  }
  public entry fun init(account: &signer) {
    owner = signer::address_of(account);
    total = 0;
  }
  public fun deposit(account: &signer, amount: u64) {
    assert!(amount > 0, "Amount must be positive");
    total = total + amount;
  }
}