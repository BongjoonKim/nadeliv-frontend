import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import { Container } from "@chakra-ui/react";
import {
  Calendar,
  Tag,
  Eye,
  EyeOff,
  ArrowLeft,
  Plus,
  X,
  Plane,
} from "lucide-react";
import { useCreateTravel } from "../../../../hooks/useTravelQueries";
import { DEFAULT_DASHBOARD_ITEMS } from "../../../../constants/travelDashboardItems";
import DestinationField from "./DestinationField";
import {
  TravelCreateRequest,
  TravelVisibility,
} from "../../../../types/travel/travelTypes";

export interface TravelCreateProjectProps {}

function TravelCreateProject(props: TravelCreateProjectProps) {
  const navigate = useNavigate();
  const createTravel = useCreateTravel();
  const [loaded, setLoaded] = useState(false);
  const [tagInput, setTagInput] = useState("");

  const [form, setForm] = useState<TravelCreateRequest>({
    title: "",
    description: "",
    visibility: "PRIVATE",
    startDate: "",
    endDate: "",
    destination: "",
    tags: [],
  });

  useEffect(() => {
    setLoaded(true);
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleVisibilityToggle = () => {
    setForm((prev) => ({
      ...prev,
      visibility:
        prev.visibility === "PRIVATE" ? "PUBLIC" : "PRIVATE",
    }));
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !form.tags?.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        tags: [...(prev.tags || []), trimmed],
      }));
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags?.filter((t) => t !== tag),
    }));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    try {
      // 대시보드 기본 구성(위젯·표시방식)을 프로젝트에 함께 저장
      const result = await createTravel.mutateAsync({
        ...form,
        dashboardItems: DEFAULT_DASHBOARD_ITEMS,
      });
      navigate(`/travel/dashboard/${result.id}`);
    } catch (error) {
      console.error("Travel creation failed:", error);
    }
  };

  const isFormValid = form.title.trim().length > 0;

  return (
    <Container
      maxW="7xl"
      px={{ base: 4, sm: 6, lg: 8 }}
      h={"100%"}
      flex={"1"}
      flexDirection={"column"}
      display={"flex"}
    >
    <StyledTravelCreateProject>
      <div className="create-header">
        <button className="back-btn" onClick={() => navigate("/travel/home")}>
          <ArrowLeft size={20} />
          <span>Back</span>
        </button>
      </div>

      <div className="create-content">
        <div className="create-title-section">
          <div className="create-icon-wrap">
            <Plane size={28} />
          </div>
          <h1 className="create-heading">New Travel Project</h1>
          <p className="create-subheading">
            Plan your next adventure
          </p>
        </div>

        <form className="create-form" onSubmit={handleSubmit}>
          {/* Title */}
          <div className="form-group">
            <label className="form-label">Title</label>
            <input
              type="text"
              name="title"
              className="form-input"
              placeholder="Where are you going?"
              value={form.title}
              onChange={handleChange}
              maxLength={100}
            />
            <span className="char-count">{form.title.length}/100</span>
          </div>

          {/* Destination — Google Places 자동완성으로 지도 위치에 연결 */}
          <DestinationField
            value={form.destination || ""}
            place={form.destinationPlace}
            onChange={(destination, destinationPlace) =>
              setForm((prev) => ({ ...prev, destination, destinationPlace }))
            }
          />

          {/* Dates */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                <Calendar size={14} />
                Start Date
              </label>
              <input
                type="date"
                name="startDate"
                className="form-input"
                value={form.startDate || ""}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                <Calendar size={14} />
                End Date
              </label>
              <input
                type="date"
                name="endDate"
                className="form-input"
                value={form.endDate || ""}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              name="description"
              className="form-textarea"
              placeholder="What's this trip about?"
              value={form.description || ""}
              onChange={handleChange}
              rows={4}
              maxLength={2000}
            />
            <span className="char-count">
              {(form.description || "").length}/2000
            </span>
          </div>

          {/* Tags */}
          <div className="form-group">
            <label className="form-label">
              <Tag size={14} />
              Tags
            </label>
            <div className="tags-input-wrap">
              {form.tags?.map((tag) => (
                <span key={tag} className="tag-chip">
                  {tag}
                  <button
                    type="button"
                    className="tag-remove"
                    onClick={() => handleRemoveTag(tag)}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <input
                type="text"
                className="tag-input"
                placeholder="Add tag and press Enter"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
              />
            </div>
          </div>

          {/* Visibility */}
          <div className="form-group">
            <label className="form-label">Visibility</label>
            <button
              type="button"
              className={`visibility-toggle ${form.visibility === "PUBLIC" ? "public" : "private"}`}
              onClick={handleVisibilityToggle}
            >
              {form.visibility === "PUBLIC" ? (
                <>
                  <Eye size={16} />
                  <span>Public</span>
                </>
              ) : (
                <>
                  <EyeOff size={16} />
                  <span>Private</span>
                </>
              )}
            </button>
          </div>

          {/* Submit */}
          <div className="form-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={() => navigate("/travel/home")}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-create"
              disabled={!isFormValid || createTravel.isPending}
            >
              {createTravel.isPending ? (
                <span className="loading-spinner" />
              ) : (
                <>
                  <Plus size={18} />
                  Create Project
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </StyledTravelCreateProject>
    </Container>
  );
}

export default TravelCreateProject;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const StyledTravelCreateProject = styled.div`
  width: 100%;
  min-height: 100%;
  padding: 1rem 2rem 3rem;
  font-family: "Noto Sans KR", sans-serif;
  color: #e8eaeb;

  .create-header {
    margin-bottom: 2rem;
    width: 100%;
  }

  .back-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.04);
    border-radius: 12px;
    color: #c7d2cc;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.25s ease;

    &:hover {
      background: rgba(80, 107, 92, 0.18);
      border-color: rgba(80, 107, 92, 0.35);
      color: #ffffff;
    }
  }

  .create-content {
    max-width: 640px;
    margin: 0 auto;
  }

  .create-title-section {
    text-align: center;
    margin-bottom: 2.5rem;
  }

  .create-icon-wrap {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 20px;
    background: linear-gradient(135deg, rgba(56, 104, 81, 0.35), rgba(46, 87, 62, 0.18));
    border: 1px solid rgba(80, 107, 92, 0.35);
    color: #7fb89a;
    margin-bottom: 1rem;
  }

  .create-heading {
    font-family: "Playfair Display", serif;
    font-size: 32px;
    font-weight: 700;
    color: #ffffff;
    margin-bottom: 6px;
  }

  .create-subheading {
    font-size: 15px;
    color: #94a3a0;
    font-weight: 300;
  }

  .create-form {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    position: relative;
  }

  .form-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: #c7d2cc;
    letter-spacing: 0.02em;
  }

  .form-input {
    padding: 12px 16px;
    border: 1.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    font-size: 15px;
    font-family: "Noto Sans KR", sans-serif;
    color: #ffffff;
    background: #14191a;
    transition: all 0.25s ease;
    outline: none;

    &:focus {
      border-color: rgba(80, 107, 92, 0.55);
      box-shadow: 0 0 0 3px rgba(46, 87, 62, 0.18);
      background: #1a2021;
    }

    &::placeholder {
      color: rgba(255, 255, 255, 0.28);
    }

    /* Date 입력 컬러 보정 (다크 배경 대응) */
    &[type="date"] {
      color-scheme: dark;
    }
  }

  .form-textarea {
    padding: 12px 16px;
    border: 1.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    font-size: 15px;
    font-family: "Noto Sans KR", sans-serif;
    color: #ffffff;
    background: #14191a;
    transition: all 0.25s ease;
    outline: none;
    resize: vertical;
    min-height: 100px;

    &:focus {
      border-color: rgba(80, 107, 92, 0.55);
      box-shadow: 0 0 0 3px rgba(46, 87, 62, 0.18);
      background: #1a2021;
    }

    &::placeholder {
      color: rgba(255, 255, 255, 0.28);
    }
  }

  .char-count {
    position: absolute;
    right: 12px;
    bottom: 10px;
    font-size: 11px;
    color: rgba(255, 255, 255, 0.35);
    pointer-events: none;
  }

  .form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }

  /* Tags */
  .tags-input-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 10px 14px;
    border: 1.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    background: #14191a;
    min-height: 48px;
    align-items: center;
    transition: all 0.25s ease;

    &:focus-within {
      border-color: rgba(80, 107, 92, 0.55);
      box-shadow: 0 0 0 3px rgba(46, 87, 62, 0.18);
      background: #1a2021;
    }
  }

  .tag-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    background: rgba(80, 107, 92, 0.22);
    color: #b6d4c1;
    border: 1px solid rgba(80, 107, 92, 0.35);
    border-radius: 20px;
    font-size: 13px;
    font-weight: 500;
  }

  .tag-remove {
    display: flex;
    align-items: center;
    border: none;
    background: none;
    color: #b6d4c1;
    cursor: pointer;
    padding: 0;
    margin-left: 2px;

    &:hover {
      color: #ff8a7a;
    }
  }

  .tag-input {
    flex: 1;
    min-width: 120px;
    border: none;
    outline: none;
    font-size: 14px;
    font-family: "Noto Sans KR", sans-serif;
    color: #ffffff;
    background: transparent;

    &::placeholder {
      color: rgba(255, 255, 255, 0.28);
    }
  }

  /* Visibility */
  .visibility-toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    border: 1.5px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    background: #14191a;
    color: #c7d2cc;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.25s ease;
    width: fit-content;

    &.public {
      border-color: rgba(80, 107, 92, 0.45);
      background: rgba(46, 87, 62, 0.22);
      color: #7fb89a;
    }

    &:hover {
      border-color: rgba(80, 107, 92, 0.55);
      background: #1a2021;
    }
  }

  /* Actions */
  .form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 1rem;
    padding-top: 1.5rem;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }

  .btn-cancel {
    padding: 12px 24px;
    border: 1.5px solid rgba(255, 255, 255, 0.1);
    border-radius: 14px;
    background: transparent;
    color: #c7d2cc;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.25s ease;

    &:hover {
      background: rgba(255, 255, 255, 0.04);
      color: #ffffff;
    }
  }

  .btn-create {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 12px 28px;
    border: 1px solid rgba(80, 107, 92, 0.4);
    border-radius: 14px;
    background: #2f5743;
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.25s ease;
    min-width: 160px;
    justify-content: center;

    &:hover:not(:disabled) {
      background: #386851;
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(46, 87, 62, 0.45);
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  }

  .loading-spinner {
    width: 18px;
    height: 18px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-top-color: #fff;
    border-radius: 50%;
    animation: ${spin} 0.6s linear infinite;
  }

  @media screen and (max-width: 600px) {
    padding: 1rem;

    .create-heading {
      font-size: 26px;
    }

    .form-row {
      grid-template-columns: 1fr;
    }

    .form-actions {
      flex-direction: column;
    }

    .btn-cancel,
    .btn-create {
      width: 100%;
      justify-content: center;
    }
  }
`;
