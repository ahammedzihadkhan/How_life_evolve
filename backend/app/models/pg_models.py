from __future__ import annotations

import enum
import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import (
    ARRAY,
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Enum as SAEnum,
    FetchedValue,
    ForeignKey,
    Identity,
    Index,
    Integer,
    JSON,
    SmallInteger,
    Text,
    UniqueConstraint,
    Uuid,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import CITEXT, JSONB, TSVECTOR
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql.expression import ClauseElement

from app.db.postgres import Base


# ---------------------------------------------------------------------------
# Portable column type aliases & defaults (native PostgreSQL + SQLite tests)
# ---------------------------------------------------------------------------
class _EmptyTextArray(ClauseElement):
    inherit_cache = True


@compiles(_EmptyTextArray, "postgresql")
def _compile_empty_text_array_pg(_element: Any, _compiler: Any, **_kw: Any) -> str:
    return "'{}'::text[]"


@compiles(_EmptyTextArray)
def _compile_empty_text_array_default(_element: Any, _compiler: Any, **_kw: Any) -> str:
    return "'[]'"


JSONBType = JSON().with_variant(JSONB(), "postgresql")
CITextType = Text().with_variant(CITEXT(), "postgresql")
TextArrayType = JSON().with_variant(ARRAY(Text()), "postgresql")
TSVectorType = Text().with_variant(TSVECTOR(), "postgresql")
BigIntPKType = BigInteger().with_variant(Integer(), "sqlite")


# ---------------------------------------------------------------------------
# Phase 1 PostgreSQL Enums
# ---------------------------------------------------------------------------
class UserRole(str, enum.Enum):
    member = "member"
    reviewer = "reviewer"
    admin = "admin"


class ProfessionKind(str, enum.Enum):
    school_student = "school_student"
    undergrad = "undergrad"
    grad_student = "grad_student"
    teacher = "teacher"
    researcher = "researcher"
    bioinformatician = "bioinformatician"
    clinician = "clinician"
    developer = "developer"
    curious_learner = "curious_learner"
    other = "other"


class LearnerLevel(str, enum.Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class BlogStatus(str, enum.Enum):
    draft = "draft"
    pending = "pending"
    approved = "approved"
    revision_requested = "revision_requested"
    rejected = "rejected"


class RoadmapNodeKind(str, enum.Enum):
    chapter = "chapter"
    lab = "lab"
    myth = "myth"
    video = "video"
    paper = "paper"
    quiz = "quiz"


class NodeProgressState(str, enum.Enum):
    started = "started"
    completed = "completed"


class PostKind(str, enum.Enum):
    meme = "meme"
    thought = "thought"
    reel = "reel"
    video_link = "video_link"
    paper_share = "paper_share"


class ReactionKind(str, enum.Enum):
    like = "like"
    star = "star"
    brain = "brain"


USER_ROLE_ENUM = SAEnum(UserRole, name="user_role", schema="public", create_type=False)
PROFESSION_KIND_ENUM = SAEnum(
    ProfessionKind, name="profession_kind", schema="public", create_type=False
)
LEARNER_LEVEL_ENUM = SAEnum(
    LearnerLevel, name="learner_level", schema="public", create_type=False
)
BLOG_STATUS_ENUM = SAEnum(
    BlogStatus, name="blog_status", schema="public", create_type=False
)
ROADMAP_NODE_KIND_ENUM = SAEnum(
    RoadmapNodeKind, name="roadmap_node_kind", schema="public", create_type=False
)
NODE_PROGRESS_STATE_ENUM = SAEnum(
    NodeProgressState, name="node_progress_state", schema="public", create_type=False
)
POST_KIND_ENUM = SAEnum(
    PostKind, name="post_kind", schema="public", create_type=False
)
REACTION_KIND_ENUM = SAEnum(
    ReactionKind, name="reaction_kind", schema="public", create_type=False
)


# ---------------------------------------------------------------------------
# 1. profiles
# ---------------------------------------------------------------------------
class Profile(Base):
    __tablename__ = "profiles"
    __table_args__ = (
        CheckConstraint("length(bio) <= 500", name="ck_profiles_bio_len"),
        CheckConstraint(
            "preferred_lang IN ('en', 'bn')", name="ck_profiles_preferred_lang"
        ),
        CheckConstraint(
            "handle IS NULL OR handle::text ~ '^[a-zA-Z0-9_.-]{3,40}$'",
            name="ck_profiles_handle_format",
        ).ddl_if(dialect="postgresql"),
        Index("idx_profiles_role", "role"),
        Index(
            "idx_profiles_interests",
            "interests",
            postgresql_using="gin",
        ),
        {"schema": "public"},
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    handle: Mapped[str | None] = mapped_column(CITextType, unique=True, nullable=True)
    display_name: Mapped[str] = mapped_column(Text, nullable=False, default="")
    bio: Mapped[str] = mapped_column(Text, nullable=False, default="")
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    avatar_color: Mapped[str] = mapped_column(
        Text, nullable=False, default="#0f766e", server_default=text("'#0f766e'")
    )
    role: Mapped[UserRole] = mapped_column(
        USER_ROLE_ENUM,
        nullable=False,
        default=UserRole.member,
        server_default=text("'member'"),
    )
    is_verified_researcher: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    profession_kind: Mapped[ProfessionKind | None] = mapped_column(
        PROFESSION_KIND_ENUM, nullable=True
    )
    profession_title: Mapped[str | None] = mapped_column(Text, nullable=True)
    institution: Mapped[str | None] = mapped_column(Text, nullable=True)
    field: Mapped[str | None] = mapped_column(Text, nullable=True)
    orcid: Mapped[str | None] = mapped_column(Text, nullable=True)
    scholar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    website: Mapped[str | None] = mapped_column(Text, nullable=True)
    learner_level: Mapped[LearnerLevel | None] = mapped_column(
        LEARNER_LEVEL_ENUM, nullable=True
    )
    interests: Mapped[list[str]] = mapped_column(
        TextArrayType,
        nullable=False,
        default=list,
        server_default=_EmptyTextArray(),
    )
    preferred_lang: Mapped[str] = mapped_column(
        Text, nullable=False, default="en", server_default=text("'en'")
    )
    preferences: Mapped[dict[str, Any]] = mapped_column(
        JSONBType,
        nullable=False,
        default=dict,
        server_default=text("'{}'"),
    )
    onboarding_completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    progress_rows: Mapped[list[UserProgress]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    quiz_attempts: Mapped[list[QuizAttempt]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    blog_posts: Mapped[list[BlogPost]] = relationship(
        back_populates="author", foreign_keys="BlogPost.author_id"
    )


# ---------------------------------------------------------------------------
# 2. user_progress
# ---------------------------------------------------------------------------
class UserProgress(Base):
    __tablename__ = "user_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "chapter_id", name="uq_user_progress_user_chapter"),
        CheckConstraint("reading_seconds >= 0", name="ck_user_progress_reading_seconds"),
        Index("idx_user_progress_user_last_read", "user_id", text("last_read_at DESC")),
        Index("idx_user_progress_chapter", "chapter_id"),
        {"schema": "public"},
    )

    id: Mapped[int] = mapped_column(
        BigIntPKType, Identity(always=True), primary_key=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    chapter_id: Mapped[str] = mapped_column(Text, nullable=False)
    is_completed: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    is_bookmarked: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    reading_seconds: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_read_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    user: Mapped[Profile] = relationship(back_populates="progress_rows")


# ---------------------------------------------------------------------------
# 3. quiz_attempts
# ---------------------------------------------------------------------------
class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"
    __table_args__ = (
        UniqueConstraint("user_id", "chapter_id", name="uq_quiz_attempts_user_chapter"),
        CheckConstraint("score >= 0", name="ck_quiz_attempts_score_nonneg"),
        CheckConstraint("total > 0 AND score <= total", name="ck_quiz_attempts_score_le_total"),
        Index("idx_quiz_attempts_user", "user_id", text("updated_at DESC")),
        {"schema": "public"},
    )

    id: Mapped[int] = mapped_column(
        BigIntPKType, Identity(always=True), primary_key=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    chapter_id: Mapped[str] = mapped_column(Text, nullable=False)
    score: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    total: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    selected_answers: Mapped[dict[str, Any]] = mapped_column(
        JSONBType,
        nullable=False,
        default=dict,
        server_default=text("'{}'"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    user: Mapped[Profile] = relationship(back_populates="quiz_attempts")


# ---------------------------------------------------------------------------
# 4. chapter_overrides
# ---------------------------------------------------------------------------
class ChapterOverride(Base):
    __tablename__ = "chapter_overrides"
    __table_args__ = (
        UniqueConstraint("chapter_id", "lang", name="uq_chapter_overrides_chapter_lang"),
        CheckConstraint("lang IN ('en', 'bn')", name="ck_chapter_overrides_lang"),
        CheckConstraint(
            "estimated_minutes IS NULL OR estimated_minutes > 0",
            name="ck_chapter_overrides_minutes",
        ),
        Index("idx_chapter_overrides_chapter", "chapter_id"),
        {"schema": "public"},
    )

    id: Mapped[int] = mapped_column(
        BigIntPKType, Identity(always=True), primary_key=True
    )
    chapter_id: Mapped[str] = mapped_column(Text, nullable=False)
    lang: Mapped[str] = mapped_column(
        Text, nullable=False, default="en", server_default=text("'en'")
    )
    title: Mapped[str | None] = mapped_column(Text, nullable=True)
    short_title: Mapped[str | None] = mapped_column(Text, nullable=True)
    subtitle: Mapped[str | None] = mapped_column(Text, nullable=True)
    level: Mapped[LearnerLevel | None] = mapped_column(LEARNER_LEVEL_ENUM, nullable=True)
    estimated_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    payload: Mapped[dict[str, Any]] = mapped_column(
        JSONBType,
        nullable=False,
        default=dict,
        server_default=text("'{}'"),
    )
    updated_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )


# ---------------------------------------------------------------------------
# 5. moderation_logs
# ---------------------------------------------------------------------------
class ModerationLog(Base):
    __tablename__ = "moderation_logs"
    __table_args__ = (
        CheckConstraint(
            "target_type IN ('blog', 'post', 'comment', 'profile', 'chapter', 'paper', 'other')",
            name="ck_moderation_logs_target_type",
        ),
        Index("idx_moderation_logs_recent", text("created_at DESC")),
        Index("idx_moderation_logs_target", "target_type", "target_id"),
        {"schema": "public"},
    )

    id: Mapped[int] = mapped_column(
        BigIntPKType, Identity(always=True), primary_key=True
    )
    actor_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="SET NULL"),
        nullable=True,
    )
    target_type: Mapped[str] = mapped_column(Text, nullable=False)
    target_id: Mapped[str] = mapped_column(Text, nullable=False)
    action: Mapped[str] = mapped_column(Text, nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    metadata_json: Mapped[dict[str, Any]] = mapped_column(
        "metadata",
        JSONBType,
        nullable=False,
        default=dict,
        server_default=text("'{}'"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 6. blog_posts
# ---------------------------------------------------------------------------
class BlogPost(Base):
    __tablename__ = "blog_posts"
    __table_args__ = (
        CheckConstraint(
            "category IN ('evolution', 'bioinformatics', 'bioinformetrics')",
            name="ck_blog_posts_category",
        ),
        CheckConstraint(
            "series IS NULL OR series IN ('myth-vs-science', 'evolution-in-real-life', 'cs-meets-biology', 'paper-breakdowns')",
            name="ck_blog_posts_series",
        ),
        CheckConstraint("read_minutes > 0", name="ck_blog_posts_read_minutes"),
        CheckConstraint("word_count >= 0", name="ck_blog_posts_word_count_nonneg"),
        Index("idx_blog_posts_status_pub", "status", text("published_at DESC")),
        Index("idx_blog_posts_status_created_asc", "status", text("created_at ASC")),
        Index("idx_blog_posts_author", "author_id", text("created_at DESC")),
        Index("idx_blog_posts_tags_en", "tags_en", postgresql_using="gin"),
        Index("idx_blog_posts_search_vector", "search_vector", postgresql_using="gin"),
        {"schema": "public"},
    )

    id: Mapped[int] = mapped_column(
        BigIntPKType, Identity(always=True), primary_key=True
    )
    slug: Mapped[str] = mapped_column(CITextType, unique=True, nullable=False)
    author_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="RESTRICT"),
        nullable=False,
    )
    category: Mapped[str] = mapped_column(Text, nullable=False)
    series: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[BlogStatus] = mapped_column(
        BLOG_STATUS_ENUM,
        nullable=False,
        default=BlogStatus.draft,
        server_default=text("'draft'"),
    )
    review_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="SET NULL"),
        nullable=True,
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    read_minutes: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=4, server_default=text("4")
    )
    title_en: Mapped[str] = mapped_column(Text, nullable=False)
    title_bn: Mapped[str] = mapped_column(Text, nullable=False, default="")
    excerpt_en: Mapped[str] = mapped_column(Text, nullable=False, default="")
    excerpt_bn: Mapped[str] = mapped_column(Text, nullable=False, default="")
    html_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    html_bn: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    blocks: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONBType,
        nullable=False,
        default=list,
        server_default=text("'[]'"),
    )
    references_list: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONBType,
        nullable=False,
        default=list,
        server_default=text("'[]'"),
    )
    related_chapter_id: Mapped[str | None] = mapped_column(Text, nullable=True)
    tags_en: Mapped[list[str]] = mapped_column(
        TextArrayType,
        nullable=False,
        default=list,
        server_default=_EmptyTextArray(),
    )
    tags_bn: Mapped[list[str]] = mapped_column(
        TextArrayType,
        nullable=False,
        default=list,
        server_default=_EmptyTextArray(),
    )
    word_count: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    has_references: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    is_bilingual: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    flagged_keywords: Mapped[list[str]] = mapped_column(
        TextArrayType,
        nullable=False,
        default=list,
        server_default=_EmptyTextArray(),
    )
    submitted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # Populated automatically as a GENERATED ALWAYS AS (...) STORED column in PostgreSQL
    search_vector: Mapped[str | None] = mapped_column(
        TSVectorType,
        nullable=True,
        server_default=FetchedValue(for_update=True),
    )
    published_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    author: Mapped[Profile] = relationship(
        back_populates="blog_posts", foreign_keys=[author_id]
    )


# ---------------------------------------------------------------------------
# 7. roadmaps
# ---------------------------------------------------------------------------
class Roadmap(Base):
    __tablename__ = "roadmaps"
    __table_args__ = (
        CheckConstraint("estimated_hours > 0", name="ck_roadmaps_estimated_hours"),
        Index("idx_roadmaps_sort_order", text("sort_order ASC")),
        {"schema": "public"},
    )

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    slug: Mapped[str] = mapped_column(CITextType, unique=True, nullable=False)
    title_en: Mapped[str] = mapped_column(Text, nullable=False)
    title_bn: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    description_en: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    description_bn: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    level: Mapped[LearnerLevel] = mapped_column(
        LEARNER_LEVEL_ENUM,
        nullable=False,
        default=LearnerLevel.beginner,
        server_default=text("'beginner'"),
    )
    estimated_hours: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=1, server_default=text("1")
    )
    sort_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    is_published: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    nodes: Mapped[list[RoadmapNode]] = relationship(
        back_populates="roadmap", cascade="all, delete-orphan"
    )
    edges: Mapped[list[RoadmapEdge]] = relationship(
        back_populates="roadmap", cascade="all, delete-orphan"
    )


# ---------------------------------------------------------------------------
# 8. roadmap_nodes
# ---------------------------------------------------------------------------
class RoadmapNode(Base):
    __tablename__ = "roadmap_nodes"
    __table_args__ = (
        CheckConstraint(
            "estimated_minutes > 0", name="ck_roadmap_nodes_estimated_minutes"
        ),
        Index("idx_roadmap_nodes_roadmap_order", "roadmap_id", text("sort_order ASC")),
        Index("idx_roadmap_nodes_content_ref", "content_ref"),
        {"schema": "public"},
    )

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    roadmap_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("public.roadmaps.id", ondelete="CASCADE"),
        nullable=False,
    )
    title_en: Mapped[str] = mapped_column(Text, nullable=False)
    title_bn: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    description_en: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    description_bn: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    kind: Mapped[RoadmapNodeKind] = mapped_column(
        ROADMAP_NODE_KIND_ENUM, nullable=False
    )
    content_ref: Mapped[str] = mapped_column(Text, nullable=False)
    position_x: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    position_y: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    estimated_minutes: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=10, server_default=text("10")
    )
    sort_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    roadmap: Mapped[Roadmap] = relationship(back_populates="nodes")
    progress_rows: Mapped[list[NodeProgress]] = relationship(
        back_populates="node", cascade="all, delete-orphan"
    )


# ---------------------------------------------------------------------------
# 9. roadmap_edges
# ---------------------------------------------------------------------------
class RoadmapEdge(Base):
    __tablename__ = "roadmap_edges"
    __table_args__ = (
        UniqueConstraint("from_node", "to_node", name="uq_roadmap_edges_pair"),
        CheckConstraint("from_node <> to_node", name="ck_roadmap_edges_no_self_loop"),
        Index("idx_roadmap_edges_roadmap", "roadmap_id"),
        Index("idx_roadmap_edges_to_node", "to_node"),
        {"schema": "public"},
    )

    id: Mapped[int] = mapped_column(
        BigIntPKType, Identity(always=True), primary_key=True
    )
    roadmap_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("public.roadmaps.id", ondelete="CASCADE"),
        nullable=False,
    )
    from_node: Mapped[str] = mapped_column(
        Text,
        ForeignKey("public.roadmap_nodes.id", ondelete="CASCADE"),
        nullable=False,
    )
    to_node: Mapped[str] = mapped_column(
        Text,
        ForeignKey("public.roadmap_nodes.id", ondelete="CASCADE"),
        nullable=False,
    )

    roadmap: Mapped[Roadmap] = relationship(back_populates="edges")


# ---------------------------------------------------------------------------
# 10. node_progress
# ---------------------------------------------------------------------------
class NodeProgress(Base):
    __tablename__ = "node_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "node_id", name="uq_node_progress_user_node"),
        Index("idx_node_progress_user", "user_id", text("updated_at DESC")),
        Index("idx_node_progress_node", "node_id"),
        {"schema": "public"},
    )

    id: Mapped[int] = mapped_column(
        BigIntPKType, Identity(always=True), primary_key=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    node_id: Mapped[str] = mapped_column(
        Text,
        ForeignKey("public.roadmap_nodes.id", ondelete="CASCADE"),
        nullable=False,
    )
    state: Mapped[NodeProgressState] = mapped_column(
        NODE_PROGRESS_STATE_ENUM,
        nullable=False,
        default=NodeProgressState.started,
        server_default=text("'started'"),
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    node: Mapped[RoadmapNode] = relationship(back_populates="progress_rows")


# ---------------------------------------------------------------------------
# 11. posts
# ---------------------------------------------------------------------------
class Post(Base):
    __tablename__ = "posts"
    __table_args__ = (
        CheckConstraint("length(body) <= 1000", name="ck_posts_body_len"),
        CheckConstraint(
            "youtube_id IS NULL OR youtube_id ~ '^[A-Za-z0-9_-]{11}$'",
            name="ck_posts_youtube_id",
        ).ddl_if(dialect="postgresql"),
        CheckConstraint(
            "status IN ('visible', 'hidden', 'removed')", name="ck_posts_status"
        ),
        CheckConstraint(
            "kind <> 'video_link' OR youtube_id IS NOT NULL",
            name="ck_posts_video_link_requires_yt",
        ),
        CheckConstraint(
            "kind <> 'paper_share' OR paper_id IS NOT NULL",
            name="ck_posts_paper_share_requires_paper",
        ),
        Index(
            "idx_posts_feed_active",
            text("created_at DESC"),
            text("id DESC"),
            postgresql_where=text("deleted_at IS NULL"),
        ),
        Index("idx_posts_author_created", "author_id", text("created_at DESC")),
        Index("idx_posts_topic_tags", "topic_tags", postgresql_using="gin"),
        Index("idx_posts_status", "status"),
        {"schema": "public"},
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    kind: Mapped[PostKind] = mapped_column(POST_KIND_ENUM, nullable=False)
    body: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    media_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    youtube_id: Mapped[str | None] = mapped_column(Text, nullable=True)
    paper_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.papers.id", ondelete="SET NULL"),
        nullable=True,
    )
    topic_tags: Mapped[list[str]] = mapped_column(
        TextArrayType,
        nullable=False,
        default=list,
        server_default=_EmptyTextArray(),
    )
    fact_check_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    fact_check_myth_id: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        Text, nullable=False, default="visible", server_default=text("'visible'")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


# ---------------------------------------------------------------------------
# 12. post_reactions
# ---------------------------------------------------------------------------
class PostReaction(Base):
    __tablename__ = "post_reactions"
    __table_args__ = (
        Index("idx_post_reactions_post_kind", "post_id", "kind"),
        {"schema": "public"},
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    post_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.posts.id", ondelete="CASCADE"),
        primary_key=True,
    )
    kind: Mapped[ReactionKind] = mapped_column(REACTION_KIND_ENUM, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 13. blog_reactions
# ---------------------------------------------------------------------------
class BlogReaction(Base):
    __tablename__ = "blog_reactions"
    __table_args__ = (
        Index("idx_blog_reactions_blog_kind", "blog_post_id", "kind"),
        {"schema": "public"},
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    blog_post_id: Mapped[int] = mapped_column(
        BigIntPKType,
        ForeignKey("public.blog_posts.id", ondelete="CASCADE"),
        primary_key=True,
    )
    kind: Mapped[ReactionKind] = mapped_column(REACTION_KIND_ENUM, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 14. comments
# ---------------------------------------------------------------------------
class Comment(Base):
    __tablename__ = "comments"
    __table_args__ = (
        CheckConstraint(
            "length(trim(body)) > 0 AND length(body) <= 2000",
            name="ck_comments_body_len",
        ),
        CheckConstraint(
            "num_nonnulls(post_id, blog_post_id, paper_id) = 1",
            name="ck_comments_single_target",
        ).ddl_if(dialect="postgresql"),
        Index(
            "idx_comments_post",
            "post_id",
            text("created_at ASC"),
            postgresql_where=text("post_id IS NOT NULL AND deleted_at IS NULL"),
        ),
        Index(
            "idx_comments_blog",
            "blog_post_id",
            text("created_at ASC"),
            postgresql_where=text("blog_post_id IS NOT NULL AND deleted_at IS NULL"),
        ),
        Index(
            "idx_comments_paper",
            "paper_id",
            text("created_at ASC"),
            postgresql_where=text("paper_id IS NOT NULL AND deleted_at IS NULL"),
        ),
        {"schema": "public"},
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    post_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.posts.id", ondelete="CASCADE"),
        nullable=True,
    )
    blog_post_id: Mapped[int | None] = mapped_column(
        BigIntPKType,
        ForeignKey("public.blog_posts.id", ondelete="CASCADE"),
        nullable=True,
    )
    paper_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.papers.id", ondelete="CASCADE"),
        nullable=True,
    )
    parent_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.comments.id", ondelete="CASCADE"),
        nullable=True,
    )
    body: Mapped[str] = mapped_column(Text, nullable=False)
    is_author_response: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


# ---------------------------------------------------------------------------
# 15. follows
# ---------------------------------------------------------------------------
class Follow(Base):
    __tablename__ = "follows"
    __table_args__ = (
        CheckConstraint("follower_id <> following_id", name="ck_follows_no_self"),
        Index("idx_follows_following", "following_id"),
        {"schema": "public"},
    )

    follower_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    following_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 16. poll_votes
# ---------------------------------------------------------------------------
class PollVote(Base):
    __tablename__ = "poll_votes"
    __table_args__ = (
        Index("idx_poll_votes_poll_option", "poll_id", "option_id"),
        {"schema": "public"},
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    poll_id: Mapped[str] = mapped_column(Text, primary_key=True)
    option_id: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 17. story_views
# ---------------------------------------------------------------------------
class StoryView(Base):
    __tablename__ = "story_views"
    __table_args__ = ({"schema": "public"},)

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    story_id: Mapped[str] = mapped_column(Text, primary_key=True)
    viewed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 18. reports
# ---------------------------------------------------------------------------
class Report(Base):
    __tablename__ = "reports"
    __table_args__ = (
        CheckConstraint(
            "status IN ('open', 'actioned', 'dismissed')", name="ck_reports_status"
        ),
        Index("idx_reports_status_created", "status", text("created_at DESC")),
        {"schema": "public"},
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    reporter_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    post_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.posts.id", ondelete="CASCADE"),
        nullable=True,
    )
    comment_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.comments.id", ondelete="CASCADE"),
        nullable=True,
    )
    blog_post_id: Mapped[int | None] = mapped_column(
        BigIntPKType,
        ForeignKey("public.blog_posts.id", ondelete="CASCADE"),
        nullable=True,
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        Text, nullable=False, default="open", server_default=text("'open'")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 19. notifications
# ---------------------------------------------------------------------------
class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        Index("idx_notifications_user_created", "user_id", text("created_at DESC")),
        {"schema": "public"},
    )

    id: Mapped[int] = mapped_column(
        BigIntPKType, Identity(always=True), primary_key=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    type: Mapped[str] = mapped_column(Text, nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(
        JSONBType,
        nullable=False,
        default=dict,
        server_default=text("'{}'"),
    )
    read_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 20. papers
# ---------------------------------------------------------------------------
class Paper(Base):
    __tablename__ = "papers"
    __table_args__ = (
        CheckConstraint(
            "citation_count IS NULL OR citation_count >= 0",
            name="ck_papers_citation_count_nonneg",
        ),
        CheckConstraint(
            "source IN ('pubmed', 'biorxiv', 'medrxiv', 'europepmc', 'openalex', 'crossref', 'user_import')",
            name="ck_papers_source",
        ),
        Index("idx_papers_published_at", text("published_at DESC")),
        Index("idx_papers_topics", "topics", postgresql_using="gin"),
        Index("idx_papers_search_vector", "search_vector", postgresql_using="gin"),
        {"schema": "public"},
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    doi: Mapped[str | None] = mapped_column(Text, unique=True, nullable=True)
    pmid: Mapped[str | None] = mapped_column(Text, unique=True, nullable=True)
    preprint_id: Mapped[str | None] = mapped_column(Text, unique=True, nullable=True)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    authors: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONBType,
        nullable=False,
        default=list,
        server_default=text("'[]'"),
    )
    journal: Mapped[str | None] = mapped_column(Text, nullable=True)
    published_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_preprint: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    abstract: Mapped[str | None] = mapped_column(Text, nullable=True)
    abstract_license: Mapped[str | None] = mapped_column(Text, nullable=True)
    url: Mapped[str] = mapped_column(Text, nullable=False)
    topics: Mapped[list[str]] = mapped_column(
        TextArrayType,
        nullable=False,
        default=list,
        server_default=_EmptyTextArray(),
    )
    prerequisite_node_ids: Mapped[list[str]] = mapped_column(
        TextArrayType,
        nullable=False,
        default=list,
        server_default=_EmptyTextArray(),
    )
    citation_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    source: Mapped[str] = mapped_column(Text, nullable=False)
    search_vector: Mapped[str | None] = mapped_column(
        TSVectorType,
        nullable=True,
        server_default=FetchedValue(for_update=True),
    )
    fetched_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 21. paper_summaries
# ---------------------------------------------------------------------------
class PaperSummary(Base):
    __tablename__ = "paper_summaries"
    __table_args__ = (
        CheckConstraint("lang IN ('en', 'bn')", name="ck_paper_summaries_lang"),
        CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_paper_summaries_status",
        ),
        Index("idx_paper_summaries_paper_status", "paper_id", "status"),
        {"schema": "public"},
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    paper_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.papers.id", ondelete="CASCADE"),
        nullable=False,
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    lang: Mapped[str] = mapped_column(Text, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        Text, nullable=False, default="pending", server_default=text("'pending'")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )


# ---------------------------------------------------------------------------
# 22. paper_saves
# ---------------------------------------------------------------------------
class PaperSave(Base):
    __tablename__ = "paper_saves"
    __table_args__ = (
        Index("idx_paper_saves_paper", "paper_id"),
        {"schema": "public"},
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    paper_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.papers.id", ondelete="CASCADE"),
        primary_key=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 23. paper_authorships
# ---------------------------------------------------------------------------
class PaperAuthorship(Base):
    __tablename__ = "paper_authorships"
    __table_args__ = (
        CheckConstraint(
            "verified_via IN ('orcid', 'admin')",
            name="ck_paper_authorships_verified_via",
        ),
        Index("idx_paper_authorships_paper", "paper_id"),
        {"schema": "public"},
    )

    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    paper_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.papers.id", ondelete="CASCADE"),
        primary_key=True,
    )
    verified_via: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ---------------------------------------------------------------------------
# 24. paper_reactions
# ---------------------------------------------------------------------------
class PaperReaction(Base):
    __tablename__ = "paper_reactions"
    __table_args__ = (
        Index("idx_paper_reactions_paper_kind", "paper_id", "kind"),
        {"schema": "public"},
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    paper_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("public.papers.id", ondelete="CASCADE"),
        primary_key=True,
    )
    kind: Mapped[ReactionKind] = mapped_column(REACTION_KIND_ENUM, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


__all__ = [
    "Base",
    "BlogPost",
    "BlogReaction",
    "BlogStatus",
    "ChapterOverride",
    "Comment",
    "Follow",
    "LearnerLevel",
    "ModerationLog",
    "NodeProgress",
    "NodeProgressState",
    "Notification",
    "Paper",
    "PaperAuthorship",
    "PaperReaction",
    "PaperSave",
    "PaperSummary",
    "PollVote",
    "Post",
    "PostKind",
    "PostReaction",
    "ProfessionKind",
    "Profile",
    "QuizAttempt",
    "ReactionKind",
    "Report",
    "Roadmap",
    "RoadmapEdge",
    "RoadmapNode",
    "RoadmapNodeKind",
    "StoryView",
    "UserProgress",
    "UserRole",
]
