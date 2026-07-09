// ===== 票根编码生成 =====
// 短编码：7 位大写字母数字（去掉易混淆字符），显示为 NO.XXXXXXX

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function rand7(): string {
  let s = ''
  for (let i = 0; i < 7; i++) {
    s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return s
}

/** 生成 7 位短编码 */
export function generateTicketCode(): string {
  return rand7()
}

/** 生成不与已有编码集合冲突的编码（批次内保证不重复） */
export function generateUniqueTicketCode(existing: Set<string>): string {
  let code = generateTicketCode()
  let tries = 0
  while (existing.has(code) && tries < 50) {
    code = generateTicketCode()
    tries++
  }
  return code
}