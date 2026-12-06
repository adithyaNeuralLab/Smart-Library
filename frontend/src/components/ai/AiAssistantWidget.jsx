import { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { usePreferences } from "../../context/PreferencesContext";
import { platformService } from "../../services/platformService";
import { extractApiError } from "../../utils/formatters";
import ModalDialog from "../common/ModalDialog";

const AiAssistantWidget = () => {
    const { user } = useAuth();
    const { t } = usePreferences();

    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState([
        {
            role: "assistant",
            text: "Hi! I am your Smart Library AI Assistant. Ask me about book availability, authors, VTU recommendations, borrowing limits, or your active fines.",
            suggestions: ["Recommend books for me", "What are the borrowing rules?", "Show my borrowed books"],
        },
    ]);

    if (!user) return null;

    const sendMessage = async (textToSend) => {
        const query = String(textToSend ?? input).trim();
        if (!query || loading) return;

        setMessages((prev) => [...prev, { role: "user", text: query }]);
        if (!textToSend) setInput("");
        setLoading(true);

        try {
            const res = await platformService.chatAssistant(query);
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text: res.reply,
                    suggestions: res.suggestions || [],
                },
            ]);
        } catch (err) {
            setMessages((prev) => [
                ...prev,
                { role: "assistant", text: extractApiError(err, "Unable to reach AI assistant.") },
            ]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label={t("aiAssistant")}
                className="no-print fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-full shadow-xl font-semibold text-sm transition"
            >
                <Bot size={19} aria-hidden="true" />
                <span className="hidden sm:inline">{t("aiAssistant")}</span>
            </button>

            <ModalDialog open={open} onClose={() => setOpen(false)} title={t("aiAssistant")}>
                <div className="flex flex-col h-[26rem]">
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                        {messages.map((m, idx) => (
                            <div
                                key={idx}
                                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                            >
                                <div
                                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line ${
                                        m.role === "user"
                                            ? "bg-blue-600 text-white"
                                            : "sl-surface-muted border sl-border"
                                    }`}
                                >
                                    {m.text}
                                </div>
                                {m.suggestions?.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                        {m.suggestions.map((sug) => (
                                            <button
                                                key={sug}
                                                type="button"
                                                onClick={() => sendMessage(sug)}
                                                className="text-xs px-2.5 py-1 rounded-full border sl-border hover:bg-blue-600/10 text-blue-600 dark:text-blue-400 inline-flex items-center gap-1"
                                            >
                                                <Sparkles size={11} />
                                                {sug}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && <p className="text-xs sl-text-muted">Thinking...</p>}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            sendMessage();
                        }}
                        className="mt-4 pt-3 border-t sl-border flex gap-2"
                    >
                        <input
                            id="ai-chat-input"
                            name="aiQuery"
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={t("askAiPlaceholder")}
                            className="sl-input flex-1 rounded-xl px-3.5 py-2.5 text-sm"
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            aria-label="Send message"
                            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2.5 rounded-xl font-semibold"
                        >
                            <Send size={17} />
                        </button>
                    </form>
                </div>
            </ModalDialog>
        </>
    );
};

export default AiAssistantWidget;
