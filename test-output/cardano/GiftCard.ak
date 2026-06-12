use aiken/collection/list

type owner_state = ByteArray

validator spend(amount: Int) {
  expect amount > 0
  1
}
