using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Migrations
{
    /// <inheritdoc />
    public partial class DocumentFileType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "FileType",
                table: "Documents",
                type: "character varying(3)",
                maxLength: 3,
                nullable: false,
                defaultValue: "doc");

            // Earlier .txt uploads were identical to native documents after import.
            migrationBuilder.Sql("""
                UPDATE "Documents" SET "FileType" = 'md'
                WHERE "Content" ->> 'type' = 'markdown'
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FileType",
                table: "Documents");
        }
    }
}
