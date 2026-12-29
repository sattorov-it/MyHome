using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Infrastructure.Data.Migrations
{
    /// <summary>2 этаж и внешний вид дома. Голосование и общая ссылка удалены.</summary>
    public partial class SecondFloor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "votes");
            migrationBuilder.DropIndex(name: "IX_homes_ShareCode", table: "homes");
            migrationBuilder.DropColumn(name: "ShareCode", table: "homes");

            migrationBuilder.AddColumn<string>(name: "RoofShape", table: "homes", type: "character varying(300)", maxLength: 300, nullable: false, defaultValue: "Gable");
            migrationBuilder.AddColumn<string>(name: "RoofColor", table: "homes", type: "character varying(300)", maxLength: 300, nullable: false, defaultValue: "#9e3b2a");
            migrationBuilder.AddColumn<string>(name: "HouseColor", table: "homes", type: "character varying(300)", maxLength: 300, nullable: false, defaultValue: "#efe3cc");
            migrationBuilder.AddColumn<string>(name: "FenceKind", table: "homes", type: "character varying(300)", maxLength: 300, nullable: false, defaultValue: "Wood");
            migrationBuilder.AddColumn<string>(name: "FenceColor", table: "homes", type: "character varying(300)", maxLength: 300, nullable: false, defaultValue: "#c9a06c");

            migrationBuilder.AddColumn<int>(name: "Floor", table: "variants", type: "integer", nullable: false, defaultValue: 1);
            migrationBuilder.AddColumn<int>(name: "Floor", table: "room_wishes", type: "integer", nullable: false, defaultValue: 1);
            migrationBuilder.DropIndex(name: "IX_room_wishes_HomeId_Kind", table: "room_wishes");
            migrationBuilder.CreateIndex(name: "IX_room_wishes_HomeId_Floor_Kind", table: "room_wishes", columns: new[] { "HomeId", "Floor", "Kind" }, unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM room_wishes WHERE \"Floor\" = 2; DELETE FROM variants WHERE \"Floor\" = 2;");
            migrationBuilder.DropIndex(name: "IX_room_wishes_HomeId_Floor_Kind", table: "room_wishes");
            migrationBuilder.CreateIndex(name: "IX_room_wishes_HomeId_Kind", table: "room_wishes", columns: new[] { "HomeId", "Kind" }, unique: true);
            migrationBuilder.DropColumn(name: "Floor", table: "variants");
            migrationBuilder.DropColumn(name: "Floor", table: "room_wishes");
            migrationBuilder.DropColumn(name: "RoofShape", table: "homes");
            migrationBuilder.DropColumn(name: "RoofColor", table: "homes");
            migrationBuilder.DropColumn(name: "HouseColor", table: "homes");
            migrationBuilder.DropColumn(name: "FenceKind", table: "homes");
            migrationBuilder.DropColumn(name: "FenceColor", table: "homes");

            migrationBuilder.AddColumn<string>(name: "ShareCode", table: "homes", type: "character varying(300)", maxLength: 300, nullable: true);
            migrationBuilder.CreateIndex(name: "IX_homes_ShareCode", table: "homes", column: "ShareCode", unique: true);

            migrationBuilder.CreateTable(
                name: "votes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    VariantId = table.Column<int>(type: "integer", nullable: false),
                    VoterName = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    Stars = table.Column<int>(type: "integer", nullable: false),
                    Comment = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_votes", x => x.Id);
                    table.CheckConstraint("ck_vote_stars", "\"Stars\" BETWEEN 1 AND 5");
                    table.ForeignKey(
                        name: "FK_votes_variants_VariantId",
                        column: x => x.VariantId,
                        principalTable: "variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(name: "IX_votes_VariantId_VoterName", table: "votes", columns: new[] { "VariantId", "VoterName" }, unique: true);
        }
    }
}
