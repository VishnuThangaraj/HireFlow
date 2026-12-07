import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Briefcase, MapPin, ArrowRight } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CompanyAvatar } from "@/modules/applications/components/CompanyAvatar";
import { useApplicationsList } from "@/modules/applications/hooks/use-applications.hooks";

interface QuickSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { data: applications = [], isLoading } = useApplicationsList({
    search: query,
    sortBy: "updatedAt",
    sortOrder: "desc",
  });

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  const handleSelect = (id: string) => {
    handleClose();
    navigate(`/applications/${id}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      maxWidthClass="max-w-xl"
      hideScrollbar
    >
      <div className="space-y-4">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5c5a54] dark:text-[#9e9b91] pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a company, role, or location..."
            autoFocus
            className="w-full h-11 pl-10 pr-4 rounded-[10px] bg-[#f6f4ed] dark:bg-[#181a1f] border-[1.5px] border-[#141413]/30 dark:border-[#e5e1d5]/25 focus:border-[#141413] dark:focus:border-[#f5c438] text-sm text-[#141413] dark:text-[#f2f0e8] outline-none"
          />
        </div>

        <div className="max-h-80 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden divide-y divide-[#141413]/10 dark:divide-[#e5e1d5]/10">
          {isLoading ? (
            <div className="py-8 text-center text-xs text-[#5c5a54] dark:text-[#9e9b91]">
              Searching applications...
            </div>
          ) : applications.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <Briefcase
                size={20}
                className="mx-auto text-[#5c5a54] dark:text-[#9e9b91]"
              />
              <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
                No matching applications
              </p>
              <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91]">
                Try searching by company name, role title, or city.
              </p>
            </div>
          ) : (
            applications.slice(0, 8).map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => handleSelect(app.id)}
                className="w-full text-left py-3 px-2.5 flex items-center justify-between gap-3 hover:bg-[#f5b700]/15 dark:hover:bg-[#f5c438]/12 rounded-lg transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CompanyAvatar
                    company={app.company}
                    companyWebsite={app.companyWebsite}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8] truncate">
                      {app.jobTitle}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                      <span className="font-medium text-[#474642] dark:text-[#c6c3b8]">
                        {app.company}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin size={11} />
                        {app.location}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={app.status} size="xs" />
                  <ArrowRight
                    size={14}
                    className="text-[#5c5a54] group-hover:text-[#141413] dark:group-hover:text-[#f5c438] transition-colors"
                  />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
};

export default QuickSearchModal;
