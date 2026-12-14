using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Migrations
{
    /// <inheritdoc />
    public partial class WordDocumentType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "FileType",
                table: "Documents",
                type: "character varying(4)",
                maxLength: 4,
                nullable: false,
                defaultValue: "doc",
                oldClrType: typeof(string),
                oldType: "character varying(3)",
                oldMaxLength: 3,
                oldDefaultValue: "doc");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Earlier clients can edit these as native rich-text documents.
            migrationBuilder.Sql("""UPDATE "Documents" SET "FileType" = 'doc' WHERE "FileType" = 'docx'""");
            migrationBuilder.AlterColumn<string>(
                name: "FileType",
                table: "Documents",
                type: "character varying(3)",
                maxLength: 3,
                nullable: false,
                defaultValue: "doc",
                oldClrType: typeof(string),
                oldType: "character varying(4)",
                oldMaxLength: 4,
                oldDefaultValue: "doc");
        }
    }
}
