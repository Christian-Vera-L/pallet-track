import { describe, expect, it } from "vitest";
import { fechaHoyChile, inicioDiaChile } from "./fechas";

describe("fechas en hora de Chile", () => {
  it("a las 23:30 de Chile sigue siendo el mismo día, aunque en UTC ya sea mañana", () => {
    // 22 dic 2026 23:30 en Chile (verano, UTC-3) = 23 dic 02:30 UTC.
    expect(fechaHoyChile(new Date("2026-12-23T02:30:00Z"))).toBe("2026-12-22");
  });

  it("en verano el día empieza a las 03:00 UTC", () => {
    expect(inicioDiaChile("2026-12-22").toISOString()).toBe("2026-12-22T03:00:00.000Z");
  });

  it("en invierno el día empieza a las 04:00 UTC", () => {
    expect(inicioDiaChile("2026-07-01").toISOString()).toBe("2026-07-01T04:00:00.000Z");
  });
});
