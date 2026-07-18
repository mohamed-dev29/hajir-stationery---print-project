import { v4 as uuidv4 } from 'uuid'

const KEY = 'stationery_device_id'

export function getDeviceId() {
  try {
    let id = localStorage.getItem(KEY)
    if (!id) {
      id = uuidv4()
      localStorage.setItem(KEY, id)
    }
    return id
  } catch (e) {
    // fallback: generate ephemeral id
    return uuidv4()
  }
}
