import { expect, type Browser } from '@playwright/test'
import { book, bookLink, enter, jump, live, party, phonePage, remote, start, tab, test, tvPage, useLink, yt } from './support'

test('P2-ROOM-01 02 03 05 09 create, own, join, reload', async ({ browser }) => {
  const { tv, owner, code } = await party(browser)
  const other = await browser.newPage()
  await other.goto('/')
  await expect(other.getByRole('button', { name: 'สร้างห้อง', exact: true })).toHaveCount(1)
  await expect(other.getByText(code)).toHaveCount(0)                       // an open room is not advertised
  const friend = await phonePage(browser, `/r/${code.toLowerCase()}`)
  await enter(friend, 'ฝน', 'เข้าห้อง')
  await expect(tv.getByText('อยู่ในห้องแล้ว 2 คน: โอ๋, ฝน')).toBeVisible()   // without reloading the TV
  await friend.reload(); await live(friend)
  await expect(friend.getByTestId('now')).toContainText(code)
  await tv.reload()
  await expect(tv.getByTestId('code')).toHaveText(code)
  await expect(owner.getByTestId('now')).toContainText(code)
})

test('P2-ROOM-04 06 used QR, wrong code, empty and taken names', async ({ browser }) => {
  const { claim, code } = await party(browser)
  const late = await phonePage(browser, claim)
  await enter(late, 'มาช้า', 'เปิดห้อง')
  await expect(late.getByText('QR นี้ใช้ไปแล้ว')).toBeVisible()
  await late.goto('/')
  await late.getByRole('textbox', { name: 'รหัสห้อง' }).fill('ZZZZZZ')
  await late.getByRole('button', { name: 'เข้าร่วมห้อง' }).click()
  await expect(late.getByText('ไม่พบห้องนี้')).toBeVisible()
  await late.getByRole('textbox', { name: 'รหัสห้อง' }).fill(code)
  await late.getByRole('button', { name: 'เข้าร่วมห้อง' }).click()
  await enter(late, ' ', 'เข้าห้อง')
  await expect(late.getByText('พิมพ์ชื่อเล่นก่อนเข้าห้อง')).toBeVisible()
  await enter(late, 'โอ๋', 'เข้าห้อง')
  await expect(late.getByText('มีคนใช้ชื่อนี้ในห้องแล้ว')).toBeVisible()
})

test('P2-ROOM-13 14 a room made on the phone, opened on the TV with the code, then moved to another TV', async ({ browser }) => {
  const owner = await phonePage(browser, '/')
  await owner.getByRole('button', { name: 'สร้างห้อง', exact: true }).click()
  await enter(owner, 'โอ๋', 'เปิดห้อง')
  await expect(owner.getByText(/ยังไม่มีจอทีวี เปิด.* แล้วใส่รหัส [A-Z2-9]{6}/)).toBeVisible()
  const code = new URL(owner.url()).pathname.slice(3)
  const fon = await phonePage(browser, `/r/${code}`)
  await enter(fon, 'ฝน', 'เข้าห้อง')
  await expect(fon.getByText('รอเจ้าของห้องเปิดจอทีวี')).toBeVisible()
  await book(fon, 'แพ้ทาง')                                                          // booking does not wait for a TV
  await tab(owner, 'เพิ่มเติม'); await owner.getByRole('button', { name: 'ชวนเพื่อนเข้าห้อง' }).click()
  await expect(owner.getByRole('dialog').getByText(code, { exact: true })).toBeVisible()
  if (process.env.SHOTS) await owner.screenshot({ path: `${process.env.SHOTS}/invite.png` })
  await owner.keyboard.press('Escape')

  const tv = await tvPage(browser)
  if (process.env.SHOTS) await tv.screenshot({ path: `${process.env.SHOTS}/tvhome.png` })
  await tv.getByRole('textbox', { name: 'รหัสห้อง' }).fill('ZZZZZZ'); await tv.getByRole('button', { name: 'เปิดจอทีวี' }).click()
  await expect(tv.getByText('ไม่พบห้องนี้')).toBeVisible()
  await tv.getByRole('textbox', { name: 'รหัสห้อง' }).fill(code); await tv.getByRole('button', { name: 'เปิดจอทีวี' }).click()
  await expect(tv.getByTestId('code')).toHaveText(code)
  await expect(tv.getByText('อยู่ในห้องแล้ว 2 คน: โอ๋, ฝน')).toBeVisible()
  await expect(owner.getByText('ยังไม่มีจอทีวี')).toHaveCount(0)
  await start(tv)

  const other = await tvPage(browser)
  const open = async () => { await other.getByRole('textbox', { name: 'รหัสห้อง' }).fill(code); await other.getByRole('button', { name: 'เปิดจอทีวี' }).click() }
  await open()
  await expect(other.getByText('ห้องนี้มีจอทีวีเปิดอยู่แล้ว')).toBeVisible()
  await tab(owner, 'เพิ่มเติม'); await owner.getByRole('button', { name: 'เปลี่ยนจอทีวี' }).click()
  await owner.getByRole('dialog').getByRole('button', { name: 'เปลี่ยนจอทีวี' }).click()
  await expect(tv.getByRole('button', { name: 'สร้างห้อง', exact: true })).toBeVisible()   // the old screen lets go
  await open()
  await expect(other.getByTestId('singer')).toHaveText('ฝน', { timeout: 20_000 })          // and the song starts again on the new one
})

test('P2-ROOM-16 a remembered visit the server no longer accepts does not lock anyone out', async ({ browser }) => {
  const { code, tv } = await party(browser)
  const fon = await phonePage(browser, '/')
  await fon.evaluate(() => {
    const id = '00000000-0000-4000-8000-000000000000', b = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, ''), exp = Math.floor(Date.now() / 1000) + 86_400
    localStorage.setItem('karaoke-phone', JSON.stringify({ access_token: `${b({ alg: 'HS256' })}.${b({ sub: id, exp })}.stale`, refresh_token: 'stale', token_type: 'bearer', expires_in: 86_400, expires_at: exp, user: { id } }))
  })
  await fon.goto(`/r/${code}`)
  await enter(fon, 'ฝน', 'เข้าห้อง')
  await expect(tv.getByText('อยู่ในห้องแล้ว 2 คน: โอ๋, ฝน')).toBeVisible()
  await live(fon)
})

test('P2-ROOM-12 typing before the page has finished loading is kept', async ({ browser }) => {
  const { code, claim, tv } = await party(browser)
  const context = await browser.newContext({ viewport: { width: 390, height: 800 } })
  const slow = await context.newPage()
  await slow.route('**/_next/static/**/*.js*', async (r) => { await new Promise((done) => setTimeout(done, 1500)); await r.continue() })
  await slow.goto('/', { waitUntil: 'commit' })
  await slow.getByRole('textbox', { name: 'รหัสห้อง' }).fill(code)                                        // before any script has arrived
  await slow.getByRole('button', { name: 'เข้าร่วมห้อง' }).click()
  await expect(slow).toHaveURL(new RegExp(code))
  await enter(slow, 'เน็ตช้า', 'เข้าห้อง')
  await expect(tv.getByText('เน็ตช้า')).toBeVisible()

  await slow.goto('about:blank'); await slow.goto(claim, { waitUntil: 'commit' })
  await slow.getByLabel('ชื่อเล่นของคุณ').fill('พิมพ์ก่อน')
  await expect(slow.getByRole('button', { name: 'เปิดห้อง', exact: true })).toBeEnabled({ timeout: 20_000 })
  await expect(slow.getByLabel('ชื่อเล่นของคุณ')).toHaveValue('พิมพ์ก่อน')              // not replaced by the remembered name
})

test('P2-ROOM-10 closing asks first, then ends it for everyone', async ({ browser }) => {
  const { tv, owner, phones: [fon], code } = await party(browser, ['ฝน'])
  await tab(owner, 'เพิ่มเติม')
  await owner.getByRole('button', { name: 'ปิดห้อง' }).click()
  await expect(owner.getByText('ปิดห้องนี้ไหม')).toBeVisible()
  await expect(tv.getByTestId('code')).toBeVisible()
  await owner.getByRole('button', { name: 'ปิดห้อง' }).click()
  await expect(tv.getByRole('button', { name: 'สร้างห้อง', exact: true })).toBeVisible()
  await expect(fon.getByText('ห้องนี้ปิดแล้ว')).toBeVisible()
  await fon.goto(`/r/${code}`)
  await expect(fon.getByText('ไม่พบห้องนี้')).toBeVisible()
})

test('P3-QUE-01 03 04 05 booking and deleting across devices', async ({ browser }) => {
  const { tv, owner, phones: [fon, ton] } = await party(browser, ['ฝน', 'ต้น'])
  await book(fon, 'แพ้ทาง')
  await expect(tv.getByText('มีเพลงรออยู่ 1 เพลง')).toBeVisible({ timeout: 3000 })
  await book(ton, 'ฝุ่น')
  for (const p of [fon, ton, owner]) await tab(p, 'คิวเพลง')
  await expect(owner.getByTestId('queue').getByRole('listitem')).toHaveCount(2)
  await expect(fon.getByRole('button', { name: /^ลบเพลง/ })).toHaveCount(1)
  await expect(owner.getByRole('button', { name: /^ลบเพลง/ })).toHaveCount(2)
  await owner.getByRole('button', { name: 'ลบเพลง แพ้ทาง ออกจากคิว' }).click()
  await expect(fon.getByText('เจ้าของห้องลบ แพ้ทาง ของคุณออกจากคิว')).toBeVisible()
  await expect(fon.getByTestId('queue').getByRole('listitem')).toHaveCount(1)
  const toast = owner.locator('[data-sonner-toast]').first()
  await expect(toast).toHaveCSS('background-color', 'rgb(53, 7, 15)')               // our colours, not the library's white
  await expect(toast).toHaveCSS('opacity', '1')
  expect((await toast.boundingBox())?.width).toBe(390 - 32)
  expect((await owner.getByRole('button', { name: 'เลิกทำ' }).boundingBox())?.height).toBeGreaterThanOrEqual(44)
  if (process.env.SHOTS) await owner.screenshot({ path: `${process.env.SHOTS}/toast.png` })
  await owner.getByRole('button', { name: 'เลิกทำ' }).click()
  await expect(ton.getByTestId('queue').getByRole('listitem').first()).toContainText('แพ้ทาง')
})

test('P3-QUE-02 06 booked order, and the owner\'s play button', async ({ browser }) => {
  const { tv, owner, phones: [fon, ton] } = await party(browser, ['ฝน', 'ต้น'])
  await book(fon, 'แพ้ทาง'); await book(fon, 'คู่แท้'); await book(ton, 'ฝุ่น'); await book(ton, 'อกหัก')
  for (const p of [fon, owner]) await tab(p, 'คิวเพลง')
  const row = (p: typeof fon, i: number) => p.getByTestId('queue').getByRole('listitem').nth(i)
  for (const [i, t] of ['แพ้ทาง', 'คู่แท้', 'ฝุ่น', 'อกหัก'].entries()) await expect(row(owner, i)).toContainText(t)
  await expect(fon.getByRole('button', { name: /^ลัดคิวเพลง/ })).toHaveCount(0)
  await expect(owner.getByRole('button', { name: /^ลัดคิวเพลง/ })).toHaveCount(4)
  await owner.getByRole('button', { name: 'ลัดคิวเพลง ฝุ่น' }).click()                // nobody is singing: it starts
  await expect(tv.getByTestId('singer')).toHaveText('ต้น')
  await expect.poll(async () => (await yt(tv)).s).toBe(1)
  await owner.getByRole('button', { name: 'ลัดคิวเพลง อกหัก' }).click()
  if (process.env.SHOTS) { await owner.waitForTimeout(500); await owner.screenshot({ path: `${process.env.SHOTS}/jump.png` }) }
  await owner.getByRole('button', { name: 'ร้องเป็นเพลงถัดไป' }).click()
  await expect(row(fon, 0)).toContainText('อกหัก')
  await expect(owner.getByTestId('now')).toContainText('ฝุ่น')                         // the singer was not cut off
  if (process.env.SHOTS) await owner.screenshot({ path: `${process.env.SHOTS}/queue.png` })
  await owner.getByRole('button', { name: 'ลัดคิวเพลง คู่แท้' }).click()
  await owner.getByRole('button', { name: 'เล่นเลย ตัดเพลงที่ร้องอยู่' }).click()
  await expect(owner.getByTestId('now')).toContainText('คู่แท้')
  await expect(tv.getByTestId('nextup')).toHaveText('ฝน')
})

test('P3-QUE-07 the owner chooses booked or random at the top of the queue', async ({ browser }) => {
  const { tv, owner, phones: [fon] } = await party(browser, ['ฝน'])
  for (const t of ['แพ้ทาง', 'คู่แท้', 'ฝุ่น', 'อกหัก', 'หอม']) await book(fon, t)
  await tab(fon, 'คิวเพลง'); await tab(owner, 'คิวเพลง')
  const list = (p: typeof fon) => p.getByTestId('queue').locator('li .g b').allTextContents()
  await expect(owner.getByRole('button', { name: 'ตามคิว' })).toHaveAttribute('aria-pressed', 'true')
  await expect(fon.getByRole('button', { name: 'สุ่ม', exact: true })).toHaveCount(0)
  await expect(fon.getByText('ร้องตามลำดับที่จอง')).toBeVisible()
  const booked = await list(owner)
  expect(booked).toEqual(['แพ้ทาง', 'คู่แท้', 'ฝุ่น', 'อกหัก', 'หอม'])
  await expect.poll(async () => {                                                    // one draw may happen to match, several will not
    await owner.getByRole('button', { name: 'สุ่ม', exact: true }).click(); await owner.waitForTimeout(400)
    return (await list(owner)).join()
  }).not.toBe(booked.join())
  await expect(owner.getByRole('button', { name: 'สุ่ม', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(fon.getByText('สุ่มลำดับไว้แล้ว')).toBeVisible()
  await expect.poll(async () => (await list(fon)).join()).toBe((await list(owner)).join())
  if (process.env.SHOTS) await owner.screenshot({ path: `${process.env.SHOTS}/random.png` })
  const first = (await list(owner))[0] ?? ''
  await start(tv)
  await expect(owner.getByTestId('now')).toContainText(first)                         // sung as shown
  await remote(owner, 'หยุด')
  await expect(tv.getByText('คิวถัดไป (สุ่ม)')).toBeVisible()                         // the queue is on the TV whenever the clip is not playing
  await tab(owner, 'คิวเพลง')
  await owner.getByRole('button', { name: 'ตามคิว' }).click()
  await expect.poll(async () => (await list(fon)).join()).toBe(booked.filter((t) => t !== first).join())
})

test('P3-TV-01 03 start, pause, resume, restart, and who may', async ({ browser }) => {
  const { tv, owner, phones: [fon, ton] } = await party(browser, ['ฝน', 'ต้น'])
  await book(fon, 'แพ้ทาง')
  await tv.getByRole('button', { name: 'เริ่มร้องเลย' }).click()
  await expect(tv.getByTestId('nextup')).toHaveText('ฝน')
  await expect(fon.getByText('ถึงคิวคุณแล้ว')).toBeVisible()
  await expect(tv.getByTestId('singer')).toHaveText('ฝน')
  await expect(ton.getByTestId('now')).toContainText('กำลังร้อง · ฝน')
  await tab(ton, 'เพิ่มเติม')
  await expect(ton.getByRole('dialog').getByRole('button', { name: 'ชวนเพื่อนเข้าห้อง' })).toBeVisible()
  await expect(ton.getByRole('dialog').getByRole('button', { name: 'หยุด' })).toHaveCount(0)                    // not singing, not the owner: no remote at all
  await jump(tv, 20)
  await remote(owner, 'หยุด')
  await expect.poll(async () => (await yt(tv)).s).toBe(2)
  const held = (await yt(tv)).t
  await remote(owner, 'เล่นต่อ')
  await expect.poll(async () => (await yt(tv)).s).toBe(1)
  expect(Math.abs((await yt(tv)).t - held)).toBeLessThan(1.5)
  await remote(fon, 'เริ่มใหม่')
  await expect.poll(async () => (await yt(tv)).t).toBeLessThan(5)
})

test('P3-TV-04 a clip that will not play is explained and passed over', async ({ browser }) => {
  const { tv, phones: [fon] } = await party(browser, ['ฝน'])
  await bookLink(fon, 'https://youtu.be/BLOCKED0000'); await useLink(fon)
  await book(fon, 'แพ้ทาง')
  await tv.getByRole('button', { name: 'เริ่มร้องเลย' }).click()
  await expect(tv.getByText('เจ้าของคลิปนี้ไม่ให้เล่นนอก YouTube')).toBeVisible()
  await expect(tv.getByTestId('nextup')).toBeVisible()
  await expect(tv.locator('.scene:visible')).toContainText('แพ้ทาง')
})

test('P3-TV-05 06 a reloaded TV resumes, a phone that lost signal catches up', async ({ browser }) => {
  const { tv, phones: [fon] } = await party(browser, ['ฝน'])
  await book(fon, 'แพ้ทาง'); await start(tv)
  await jump(tv, 40); await tv.waitForTimeout(3500)
  const before = (await yt(tv)).t, at = Date.now()
  await tv.reload()
  await expect.poll(async () => { try { return (await yt(tv)).s } catch { return -9 } }).toBe(1)
  expect(Math.abs((await yt(tv)).t - (before + (Date.now() - at) / 1000))).toBeLessThan(3)

  await fon.context().setOffline(true)
  await fon.waitForTimeout(500)
  await jump(tv, 60)
  await fon.context().setOffline(false)
  await tab(fon, 'เนื้อร้อง')
  // a listed clip starts 18 s before its recording, and lines come every 2 s from second 4
  await expect.poll(async () => Number(await fon.getByTestId('lines').getAttribute('data-line')) - Math.floor(((await yt(tv)).t - 18 - 4) / 2), { timeout: 15_000 }).toBeGreaterThanOrEqual(-1)
})

test('P4-LYR-01 02 03 lyrics agree on every phone, and one fix moves them all', async ({ browser }) => {
  const { tv, owner, phones: [fon, ton] } = await party(browser, ['ฝน', 'ต้น'])
  await book(fon, 'แพ้ทาง'); await bookLink(ton, 'https://youtu.be/NOLYRIC0000'); await useLink(ton)
  await start(tv)
  await tab(fon, 'เนื้อร้อง'); await tab(ton, 'เนื้อร้อง')
  await expect(ton.getByText(/ดนตรีนำอยู่ เริ่มร้องในอีก \d+ วินาที/)).toBeVisible()
  await jump(tv, 40)
  const line = (p: typeof fon) => p.getByTestId('lines').getAttribute('data-line').then(Number)
  await expect.poll(() => line(fon)).toBeGreaterThanOrEqual(9)
  await expect.poll(async () => Math.abs((await line(fon)) - (await line(ton)))).toBeLessThanOrEqual(1)
  await expect.poll(async () => Math.abs((await line(fon)) - Math.floor(((await yt(tv)).t - 22) / 2))).toBeLessThanOrEqual(1)
  await fon.getByRole('button', { name: 'จับเวลา' }).click()
  await fon.getByRole('button', { name: 'บรรทัดทดสอบ 20', exact: true }).click()
  await expect(ton.getByTestId('fix')).toHaveText(/เร็วขึ้น 1\d\.\d วินาที|เร็วขึ้น 2\d\.\d วินาที/)
  await expect.poll(() => line(ton)).toBeGreaterThanOrEqual(18)
  await remote(owner, 'เพลงถัดไป')
  await expect(ton.getByText('ไม่พบเนื้อเพลงนี้')).toBeVisible()
  await fon.route('**/api/lyrics?**', (r) => r.fulfill({ status: 502, json: { error: 'OFFLINE' } }))
  await fon.reload()
  await expect(fon.getByText('โหลดเนื้อเพลงไม่ได้')).toBeVisible()
  await expect(fon.getByRole('button', { name: 'ลองอีกครั้ง' })).toBeVisible()
})

test('P4-ADD-01 02 03 SRCH-02 finding, pasting and duets', async ({ browser }) => {
  const { tv, phones: [fon] } = await party(browser, ['ฝน', 'ต้น'])
  const rows = fon.getByTestId('songs').getByRole('listitem')
  await expect(rows.first()).toBeVisible()
  const all = await rows.count()
  for (const g of ['ปีใหม่', 'ลูกทุ่ง', 'ร็อก', 'ป๊อป']) {
    await fon.getByRole('button', { name: g, exact: true }).click()
    await expect.poll(() => rows.count()).toBeLessThan(all)
    expect(await rows.count()).toBeGreaterThan(0)
  }
  await fon.getByRole('button', { name: 'ทั้งหมด', exact: true }).click()
  await fon.getByLabel('ค้นหาเพลง').fill('BODY slam')
  await expect(rows.first()).toContainText('bodyslam')
  await fon.getByLabel('ค้นหาเพลง').fill('ไม่มีทางเจอ')
  await expect(fon.getByText('ไม่พบเพลงนี้ในคลัง')).toBeVisible()
  await expect(fon.getByRole('button', { name: /ใน YouTube/ })).toHaveCount(0)      // no key, no button
  await bookLink(fon, 'https://example.com/clip')
  await expect(fon.getByText('ไม่พบคลิปนี้')).toBeVisible()
  await fon.getByLabel('ลิงก์คลิปคาราโอเกะ').fill('https://youtu.be/NOEMBED0000')
  await fon.getByRole('button', { name: 'ใช้คลิปนี้' }).click()
  await expect(fon.getByText('เจ้าของคลิปไม่ให้เล่นนอก YouTube')).toBeVisible()
  await fon.keyboard.press('Escape')
  await expect(fon.getByRole('dialog')).toHaveCount(0)
  await book(fon, 'คู่แท้', 'ต้น')
  await start(tv)
  await expect(tv.getByTestId('singer')).toHaveText('ฝน กับ ต้น')
})

test('P5-CHR-01 VOT-01 cheers and votes reach the TV, then the next song starts by itself', async ({ browser }) => {
  const p = await party(browser, ['ฝน', 'ต้น']), { tv, phones: [fon, ton] } = p
  await book(fon, 'แพ้ทาง'); await book(ton, 'ฝุ่น'); await start(tv)
  await tab(ton, 'เชียร์')
  for (const c of ['ปรบมือ', 'กรี๊ด', 'ส่งหัวใจ', 'จุดพลุ', 'คล้องมาลัย']) {
    await ton.getByRole('button', { name: c }).click()
    await expect(tv.getByTestId('cheers')).toContainText(`ต้น ${c}`)
    await ton.waitForTimeout(550)
  }
  await expect(tv.getByTestId('malai')).toHaveText('1')
  await jump(tv, 77.5)
  await expect(ton.getByRole('heading', { name: 'ให้คะแนนฝน' })).toBeVisible()
  await expect(fon.getByRole('dialog')).toHaveCount(0)                              // you do not score yourself
  await expect(fon.getByText('เพื่อนกำลังให้คะแนนจากมือถือ')).toBeVisible()
  await expect(tv.getByRole('heading', { name: 'ให้คะแนนในมือถือ' })).toBeVisible()
  await expect(tv.getByTestId('votetime')).toHaveText(/เหลือเวลาให้คะแนน \d+ วินาที/)
  await ton.keyboard.press('Escape')                                                 // closed by mistake: the way back stays on the page
  await expect(ton.getByRole('dialog')).toHaveCount(0)
  await ton.getByRole('button', { name: 'กดตรงนี้เพื่อให้คะแนนฝน' }).click()
  await ton.getByRole('button', { name: 'เพราะมาก' }).click()
  await expect(tv.getByTestId('score')).toHaveText('90')
  await expect(tv.getByText('จากเพื่อน 1 คน และพวงมาลัย 1 พวง')).toBeVisible()
  await expect(ton.getByText('ให้คะแนนแล้ว')).toBeVisible()
  const { owner } = p
  await owner.getByRole('button', { name: 'นักร้องตัวจริง' }).click()
  await expect(tv.getByTestId('score')).toHaveText('95')
  const all = Date.now()
  await expect(tv.getByTestId('nextup')).toHaveText('ต้น', { timeout: 8000 })        // everyone has voted: no need to wait out the clock
  expect(Date.now() - all).toBeGreaterThan(2500)
})

test('P5-NY-01 trying the countdown from the owner\'s phone: fifteen seconds, the greeting, and back to the song for everybody', async ({ browser }) => {
  const { tv, owner, phones: [fon] } = await party(browser, ['ฝน'])
  await book(fon, 'แพ้ทาง'); await start(tv); await jump(tv, 20); await tv.waitForTimeout(2600)
  await tab(fon, 'เพิ่มเติม'); await expect(fon.getByRole('dialog')).toBeVisible(); await expect(fon.getByRole('dialog').getByText('เคาต์ดาวน์')).toHaveCount(0); await fon.keyboard.press('Escape')      // the owner's
  await tab(owner, 'เพิ่มเติม'); await owner.getByRole('dialog').getByRole('button', { name: 'เคาต์ดาวน์', exact: true }).click()
  if (process.env.SHOTS) { await owner.waitForTimeout(500); await owner.screenshot({ path: `${process.env.SHOTS}/count-sheet.png` }) }
  await owner.getByRole('button', { name: 'ทดสอบนับถอยหลัง' }).click()
  const page = tv.getByTestId('newyear')
  await expect(page).toContainText('นับถอยหลังไปด้วยกัน'); await expect(page).toContainText('กำลังทดสอบ')
  await expect.poll(async () => (await yt(tv)).s).toBe(2)                            // the clip waits
  await expect(fon.getByText('จอหลักอยู่ที่หน้าเคาต์ดาวน์ เพลงพักไว้ก่อน')).toBeVisible(); await expect(fon.getByTestId('now')).toContainText('พักไว้ รอเคาต์ดาวน์')
  const held = (await yt(tv)).t, bar = () => fon.locator('.now .bar i').evaluate((e) => e.style.width), at = await (await fon.waitForTimeout(700), bar())
  await expect(tv.getByTestId('second')).toHaveText('5', { timeout: 14_000 }); const five = Date.now()
  if (process.env.SHOTS) await tv.screenshot({ path: `${process.env.SHOTS}/count-five.png` })
  await expect(tv.getByRole('heading', { name: 'สวัสดีปีใหม่ 2570' })).toBeVisible({ timeout: 7000 })
  expect(Math.abs(Date.now() - five - 5000)).toBeLessThan(900)                       // a second is a second
  expect(await bar()).toBe(at)                                                       // the phones did not run on
  await expect(page).toHaveCount(0, { timeout: 18_000 })
  await expect.poll(async () => (await yt(tv)).s).toBe(1); expect(Math.abs((await yt(tv)).t - held)).toBeLessThan(3)
  await expect(fon.getByTestId('now')).toContainText('กำลังร้อง')
})

test('P5-NY-02 standing by: the time left stays on the screen until it is closed, from the TV or the phone', async ({ browser }) => {
  const { tv, owner, phones: [fon] } = await party(browser, ['ฝน'])
  await tv.getByRole('button', { name: 'เคาต์ดาวน์', exact: true }).click()                    // before anybody sings
  const page = tv.getByTestId('newyear'), timer = page.getByRole('timer')
  await expect(page).toContainText('นับถอยหลังสู่ปีใหม่ 2570'); await expect(timer).toHaveText(/\d\d:\d\d:\d\d$/)
  const [a, b] = [await timer.textContent(), await (await tv.waitForTimeout(1500), timer.textContent())]; expect(a).not.toBe(b)
  // the same moment as Thai midnight, worked out here from the clock alone
  const left = Date.UTC(new Date(Date.now() + 7 * 36e5).getUTCFullYear() + 1, 0, 1) - 7 * 36e5 - Date.now(), shown = (await timer.textContent() ?? '').match(/(?:(\d+) วัน)?(\d\d):(\d\d):(\d\d)/)!.slice(1).map((n) => Number(n ?? 0)) as [number, number, number, number]
  expect(Math.abs((((shown[0] * 24 + shown[1]) * 60 + shown[2]) * 60 + shown[3]) * 1000 - left)).toBeLessThan(3000)
  if (process.env.SHOTS) await tv.screenshot({ path: `${process.env.SHOTS}/count-standby.png` })
  await tv.reload(); await expect(page).toContainText('นับถอยหลังสู่ปีใหม่')            // still there
  await tv.getByRole('button', { name: 'กลับไปหน้าห้อง' }).click(); await expect(page).toHaveCount(0); await expect(tv.getByTestId('code')).toBeVisible()

  await book(fon, 'แพ้ทาง'); await start(tv); await jump(tv, 30)
  await tab(owner, 'เพิ่มเติม'); await owner.getByRole('dialog').getByRole('button', { name: 'เคาต์ดาวน์', exact: true }).click(); await owner.getByRole('button', { name: 'สแตนด์บาย รอนับถอยหลัง' }).click()
  await expect(page).toBeVisible(); await expect.poll(async () => (await yt(tv)).s).toBe(2)
  await tv.getByRole('button', { name: 'ทดสอบนับถอยหลัง' }).click(); await expect(page).toContainText('กำลังทดสอบ')
  await tv.getByRole('button', { name: 'หยุดทดสอบ' }).click(); await expect(timer).toHaveText(/\d\d:\d\d:\d\d$/)      // back to standing by, not to the song
  await owner.getByRole('button', { name: /จอหลักอยู่ที่หน้าเคาต์ดาวน์/ }).click(); await owner.getByRole('button', { name: 'ปิดหน้าเคาต์ดาวน์' }).click()
  await expect(page).toHaveCount(0); await expect.poll(async () => (await yt(tv)).s).toBe(1); expect((await yt(tv)).t).toBeGreaterThan(29)
})

test('P3-LIS-01 a room for listening: songs follow each other without a call, a score or a wait', async ({ browser }) => {
  const { tv, owner, phones: [fon, ton] } = await party(browser, ['ฝน', 'ต้น'])
  await tab(fon, 'คิวเพลง'); await tab(owner, 'คิวเพลง')
  await expect(owner.getByRole('button', { name: 'ร้องคาราโอเกะ' })).toHaveAttribute('aria-pressed', 'true')
  await expect(fon.getByRole('button', { name: 'เปิดเพลงฟัง' })).toHaveCount(0)                              // the owner's choice
  await owner.getByRole('button', { name: 'เปิดเพลงฟัง' }).click()
  await expect(owner.getByRole('button', { name: 'เปิดเพลงฟัง' })).toHaveAttribute('aria-pressed', 'true')
  await expect(fon.getByText('เล่นต่อกันตามลำดับที่จอง ไม่หยุดให้คะแนน')).toBeVisible()
  if (process.env.SHOTS) { await owner.waitForTimeout(4500); await owner.screenshot({ path: `${process.env.SHOTS}/listen-queue.png` }) }

  await tab(fon, 'จองเพลง'); await fon.getByLabel('ค้นหาเพลง').fill('แพ้ทาง'); await fon.getByRole('button', { name: 'จองเพลง แพ้ทาง', exact: true }).first().click()
  await expect(fon.getByRole('dialog').getByText('ร้องกับใคร')).toHaveCount(0)                               // nobody sings
  await fon.getByRole('button', { name: 'จองเพลงนี้' }).click(); await expect(fon.getByRole('dialog')).toHaveCount(0)
  await book(ton, 'คู่แท้'); await book(fon, 'ฝุ่น')
  await tv.getByRole('button', { name: 'เริ่มเปิดเพลง' }).click()
  await expect.poll(async () => (await yt(tv)).s).toBe(1)
  await expect(ton.getByTestId('now')).toContainText('กำลังเล่น · ฝน'); await expect(ton.getByText('เพลงถัดไปเป็นของคุณ', { exact: true })).toBeVisible()
  await expect(fon.getByText('ถึงคิวคุณแล้ว')).toHaveCount(0)

  // from the end of one song to the sound of the next: what people in the room would hear as silence
  const scenes = await tv.evaluateHandle(() => { const seen: string[] = [], e = document.querySelector('.tv')!; new MutationObserver(() => seen.push(e.getAttribute('data-scene') ?? '')).observe(e, { attributes: true, attributeFilter: ['data-scene'] }); return seen })
  await tv.evaluate(() => {
    const w = window as unknown as { fakeYt: { go(s: number): void; v: string }; log: { s: number; v: string; at: number }[] }, go = w.fakeYt.go.bind(w.fakeYt)
    w.log = []; w.fakeYt.go = (s) => { w.log.push({ s, v: w.fakeYt.v, at: performance.now() }); go(s) }
  })
  await jump(tv, 77.7)
  const silence = () => tv.evaluate(() => { const { log } = window as unknown as { log: { s: number; v: string; at: number }[] }, end = log.find((l) => l.s === 0), on = end && log.find((l) => l.s === 1 && l.v !== end.v); return end && on ? on.at - end.at : null })
  await expect.poll(silence).not.toBeNull()
  expect(await silence()).toBeLessThan(2500)
  await expect(ton.getByTestId('now')).toContainText('คู่แท้'); await expect(ton.getByText('ให้คะแนน')).toHaveCount(0)
  expect((await yt(tv)).t).toBeLessThan(5)
  expect(await scenes.jsonValue()).toEqual([])                                                               // it never left the clip

  // back to singing: from the next song on, everything is as it was
  await owner.getByRole('button', { name: 'ร้องคาราโอเกะ' }).click(); await expect(owner.getByRole('button', { name: 'ร้องคาราโอเกะ' })).toHaveAttribute('aria-pressed', 'true')
  await jump(tv, 77.7)
  await expect(tv.getByRole('heading', { name: 'ให้คะแนนในมือถือ' })).toBeVisible()
  await expect(owner.getByRole('heading', { name: 'ให้คะแนนต้น' })).toBeVisible()
})

test('P3-LIS-02 listening looks for ordinary songs first, and a room that is waiting starts again by itself', async ({ browser }) => {
  const { tv, owner, code } = await party(browser)
  await tab(owner, 'คิวเพลง'); await owner.getByRole('button', { name: 'เปิดเพลงฟัง' }).click(); await expect(owner.getByRole('button', { name: 'เปิดเพลงฟัง' })).toHaveAttribute('aria-pressed', 'true')
  const { fon, asked } = await searcher(browser, code, 3)
  await tab(fon, 'จองเพลง')
  await expect(fon.getByRole('button', { name: 'เพลงปกติ' })).toHaveAttribute('aria-pressed', 'true')
  await fon.getByLabel('ค้นหาเพลง').fill('ลมหนาว'); await fon.getByRole('button', { name: 'ค้นหา', exact: true }).click()
  await fon.getByTestId('youtube').getByRole('button', { name: 'จองเพลง ลมหนาว' }).first().click(); await fon.getByRole('button', { name: 'จองเพลงนี้' }).click()
  expect(asked).toEqual([{ q: 'ลมหนาว', kind: 'song' }].map((a) => expect.objectContaining(a)))
  await tv.getByRole('button', { name: 'เริ่มเปิดเพลง' }).click(); await expect.poll(async () => (await yt(tv)).s).toBe(1)
  await jump(tv, 77.7); await expect(tv.getByTestId('code')).toBeVisible()                                    // the last one is over: the code is back for new songs
  await fon.getByTestId('youtube').getByRole('button', { name: 'จองเพลง ลมหนาว' }).nth(1).click(); await fon.getByRole('button', { name: 'จองเพลงนี้' }).click()
  await expect.poll(async () => (await yt(tv)).s).toBe(1)
})

/** A friend's phone as if the site had its YouTube key, with YouTube's answers made up here. */
async function searcher(browser: Browser, code: string, many = 1, wait = 0) {
  const fon = await phonePage(browser, '/')
  // entering from the home page, so only the page's data is changed, not the page itself
  await fon.route(new RegExp(`/r/${code}`), async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replaceAll('"searchOn":false', '"searchOn":true') }) })
  const asked: { q: string; kind: string }[] = []
  await fon.route('**/api/search', async (r) => {
    const b = r.request().postDataJSON() as { q: string; kind: string }; asked.push(b)
    if (wait) await new Promise((ok) => setTimeout(ok, wait))
    await r.fulfill({ json: Array.from({ length: many }, (_, i) => ({ video: (b.kind === 'song' ? 'SONGCLIP' : 'KARACLIP') + String(i).padStart(3, '0'), title: b.q, artist: b.kind === 'song' ? 'วงต้นฉบับ' : 'ช่องคาราโอเกะ', lead: 0 })) })
  })
  await fon.getByRole('textbox', { name: 'รหัสห้อง' }).fill(code); await fon.getByRole('button', { name: 'เข้าร่วมห้อง' }).click()
  await enter(fon, 'ฝน', 'เข้าห้อง'); await live(fon)
  return { fon, asked }
}

test('P4-SRCH-04 karaoke or ordinary songs: asked for separately, and only when the button is pressed', async ({ browser }) => {
  const { tv, code } = await party(browser), { fon, asked } = await searcher(browser, code)
  const kind = (n: string) => fon.getByRole('group', { name: 'แบบของเพลง' }).getByRole('button', { name: n }), found = fon.getByTestId('youtube')
  await expect(kind('คาราโอเกะ')).toHaveAttribute('aria-pressed', 'true')                                // karaoke unless they choose otherwise
  await fon.getByLabel('ค้นหาเพลง').fill('แพ้ทาง')
  await expect(fon.getByTestId('songs')).toContainText('แพ้ทาง')
  await fon.getByRole('button', { name: 'ค้น "แพ้ทาง" ใน YouTube' }).click()
  await expect(found).toContainText('ช่องคาราโอเกะ')

  await kind('เพลงปกติ').click()
  await expect(fon.getByTestId('songs')).toHaveCount(0); await expect(found).toHaveCount(0)              // our list is all karaoke, so it steps aside
  await expect(fon.getByText('มีเสียงนักร้องอยู่ด้วย')).toBeVisible()
  await fon.waitForTimeout(600); expect(asked.length).toBe(1)                                            // choosing costs nothing
  if (process.env.SHOTS) await fon.screenshot({ path: `${process.env.SHOTS}/song-ask.png` })
  await fon.getByLabel('ค้นหาเพลง').press('Enter')                                                       // the phone's own search key does the same
  await expect(found).toContainText('วงต้นฉบับ')
  expect(asked.map((a) => a.kind)).toEqual(['karaoke', 'song'])
  if (process.env.SHOTS) await fon.screenshot({ path: `${process.env.SHOTS}/song-found.png` })
  await found.getByRole('button', { name: 'จองเพลง แพ้ทาง' }).click(); await fon.getByRole('button', { name: 'จองเพลงนี้' }).click()
  await start(tv)
  expect((await yt(tv)).v).toBe('SONGCLIP000')

  await fon.getByLabel('ค้นหาเพลง').fill('')
  await expect(fon.getByText('พิมพ์ชื่อเพลงหรือศิลปิน')).toBeVisible()
  await kind('คาราโอเกะ').click()
  await expect(fon.getByTestId('songs').getByRole('listitem').first()).toBeVisible()
  expect(asked.length).toBe(2)
})

/** test('P4-SRCH-05 the magnifier puts the keyboard away and brings the results up', async ({ browser }) => {
  const { code } = await party(browser), { fon, asked } = await searcher(browser, code, 12, 900)
  await fon.setViewportSize({ width: 390, height: 520 })                                                  // little room, as when the same phone is also the screen
  const box = fon.getByLabel('ค้นหาเพลง'), go = fon.getByRole('button', { name: 'ค้นหา', exact: true })
  /** Where a heading sits below the top of the page, once the page has stopped moving. 
  const below = async (text: string) => {
    const top = () => fon.getByText(text, { exact: true }).evaluate((e) => Math.round(e.getBoundingClientRect().top - e.closest('.page')!.getBoundingClientRect().top))
    let last = NaN; await expect.poll(async () => { const now = await top(), still = now === last; last = now; return still }, { intervals: [150] }).toBe(true)
    return last*/
  }

  await go.click(); await expect(box).toBeFocused()                                                       // nothing typed yet: back to typing
  await box.fill('รัก'); await go.click()                                                                 // our own list
  await expect(box).not.toBeFocused()
  await expect(fon.getByText('ผลค้น "รัก" ในคลังเพลง')).toBeVisible()
  expect(await below('ผลค้น "รัก" ในคลังเพลง')).toBeLessThan(40)
  await expect(fon.getByTestId('songs').getByRole('listitem').first()).toBeInViewport({ ratio: 1 })
  expect(asked.length).toBe(0)

  await fon.getByRole('group', { name: 'แบบของเพลง' }).getByRole('button', { name: 'เพลงปกติ' }).click()
  await box.click(); await go.click()
  await expect(box).not.toBeFocused()
  await expect(fon.getByText('กำลังค้น "รัก" ใน YouTube')).toBeInViewport()                               // says so at once, before YouTube answers
  if (process.env.SHOTS) await fon.screenshot({ path: `${process.env.SHOTS}/find-busy.png` })
  await expect(fon.getByText('ผลค้น "รัก" จาก YouTube')).toBeVisible()
  expect(await below('ผลค้น "รัก" จาก YouTube')).toBeLessThan(40)
  await expect(fon.getByTestId('youtube').getByRole('listitem').nth(1)).toBeInViewport({ ratio: 1 })
  if (process.env.SHOTS) await fon.screenshot({ path: `${process.env.SHOTS}/find-found.png` })

  await box.click(); await box.press('Enter')                                                             // the same words again: only goes back down to them
  await expect(box).not.toBeFocused()
  expect(await below('ผลค้น "รัก" จาก YouTube')).toBeLessThan(40)
  expect(asked.length).toBe(1)
  await box.click(); await box.pressSequentially('แท้')                                                    // typing again never moves the page
  await expect(fon.getByRole('button', { name: 'ค้น "รักแท้" ใน YouTube' })).toBeVisible()
  await expect(box).toBeInViewport(); expect(asked.length).toBe(1)
  if (process.env.SHOTS) { await fon.setViewportSize({ width: 390, height: 780 }); await box.scrollIntoViewIfNeeded(); await fon.screenshot({ path: `${process.env.SHOTS}/find-box.png` }) }
})
