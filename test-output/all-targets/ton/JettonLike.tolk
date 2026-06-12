struct Storage {
  owner: address
  supply: int
}

contract JettonLike {
  storage: Storage
}

struct MintedEvent {
  to: address
  amount: int
}

fun init() {
  owner = in.src;
  supply = 0;
}
fun mint(amount: int) {
  supply = supply + amount;
  emit Minted(in.src, amount);
}