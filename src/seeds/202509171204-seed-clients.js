"use strict";

module.exports = {
  up: async (queryInterface) => {
    await queryInterface.bulkInsert(
      "Clients",
      [
        {
          email: "denis_shagun@mail.ru",
          first_name: "John",
          last_name: "Doe",
          company_name: "Example Corp",
          company_address: "456 Avenue, City",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      {}
    );
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete("Clients", null, {});
  },
};
