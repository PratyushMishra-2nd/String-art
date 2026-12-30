import { expect, test } from "bun:test";
import { command, digits } from "../src/make/voice.ts";
test("nails are read digit by digit", () => { expect(digits(143)).toBe("one, four, three"); expect(digits(50)).toBe("five, zero"); expect(digits(15)).toBe("one, five"); });
test("spoken commands, and nothing else", () => { expect(command("Next.")).toBe("next"); expect(command("um go back")).toBe("back"); expect(command("say it again")).toBe("again"); expect(command("one four three")).toBeNull(); expect(command("nextdoor")).toBeNull(); expect(command("constructor toString")).toBeNull(); expect(command("stop")).toBe("stop"); });
