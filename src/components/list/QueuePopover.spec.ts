import { enableAutoUnmount, mount } from "@vue/test-utils";
import { createI18n } from "vue-i18n";
import { ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import QueuePopover from "./QueuePopover.vue";
import zh from "@/i18n/locales/zh-CN.json";

const { removeAt, playAt } = vi.hoisted(() => ({ removeAt: vi.fn(), playAt: vi.fn() }));

vi.mock("@/composables/useQueuePanel", () => ({
  useQueuePanel: () => ({
    queue: ref([{ id: "1", title: "测试曲", artists: [{ name: "歌手" }], cover: "" }]),
    queueLength: ref(1),
    activePlayIndex: ref(0),
    lanRemoteQueue: ref(false),
    formatArtists: () => "歌手",
    playAt,
    removeAt,
    clearConfirmOpen: ref(false),
    clearAll: vi.fn(),
    scrollToCurrent: vi.fn(),
  }),
}));
vi.mock("@/composables/useDragSort", () => ({
  useDragSort: () => ({
    isDragging: ref(false),
    draggedIndex: ref(-1),
    dropIndicator: ref({ index: -1, position: "top" }),
    dragLabelData: ref(null),
    dragLabelPosition: ref({ top: 0, left: 0 }),
    handlePointerDown: vi.fn(),
  }),
}));
vi.mock("@/core/player", () => ({ moveInQueue: vi.fn() }));

enableAutoUnmount(afterEach);

beforeEach(() => {
  removeAt.mockReset();
  playAt.mockReset();
});

const mountPopover = (mobile: boolean) =>
  mount(QueuePopover, {
    props: { mobile, dragSort: false },
    global: {
      plugins: [createI18n({ legacy: false, locale: "zh-CN", messages: { "zh-CN": zh } })],
      stubs: {
        SVirtualList: {
          props: ["items"],
          template: `<div><template v-for="(item, index) in items" :key="item.id"><slot :item="item" :index="index" /></template></div>`,
        },
        SButton: {
          props: ["size"],
          emits: ["click"],
          template: `<button :data-size="String(size)" @click="$emit('click', $event)"><slot name="icon" /><slot /></button>`,
        },
        SImg: true,
        SDialog: true,
        IconLucideLocate: true,
        IconLucideTrash2: true,
        IconLucideX: true,
        IconLucideListMusic: true,
      },
    },
  });

describe("QueuePopover 触屏抽屉适配", () => {
  it("mobile 模式下单曲删除键常显且可点击移除、不触发播歌，顶栏键为 40px 且标题带拖拽区", async () => {
    const view = mountPopover(true);
    expect(view.find("[data-mobile-queue-drag]").exists()).toBe(true);
    const buttons = view.findAll("button");
    // 前 3 颗为顶栏定位/清空/关闭
    expect(buttons.slice(0, 3).map((b) => b.attributes("data-size"))).toEqual(["40", "40", "40"]);
    const removeBtn = buttons[3];
    expect(removeBtn.attributes("data-size")).toBe("36");
    expect(removeBtn.classes()).not.toContain("opacity-0");
    await removeBtn.trigger("click");
    expect(removeAt).toHaveBeenCalledWith(0);
    expect(playAt).not.toHaveBeenCalled();
  });

  it("桌面模式保持原有悬停显隐和紧凑按钮尺寸", () => {
    const view = mountPopover(false);
    expect(view.find("[data-mobile-queue-drag]").exists()).toBe(false);
    const buttons = view.findAll("button");
    expect(buttons.slice(0, 3).map((b) => b.attributes("data-size"))).toEqual([
      "small",
      "small",
      "small",
    ]);
    expect(buttons[3].attributes("data-size")).toBe("tiny");
    expect(buttons[3].classes()).toContain("opacity-0");
  });
});
